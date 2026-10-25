import { _decorator, Graphics, director, gfx, RenderingSubMesh, MeshRenderData, sys } from 'cc';

const attributes = [
  new gfx.Attribute(gfx.AttributeName.ATTR_POSITION, gfx.Format.RGB32F),
  new gfx.Attribute(gfx.AttributeName.ATTR_COLOR, gfx.Format.RGBA32F),
  new gfx.Attribute('a_dist', gfx.Format.R32F),
];
const stride = 32;
const capacity = (bytes: number) => 2 ** Math.ceil(Math.log2(Math.max(256, bytes)));

/** Cocos 3.8.8 WebGL Graphics reserves 65,535 vertices per shape by default.
 * Keep its assembler; own and release compact GPU buffers sized to geometry.
 * Engine upgrade checkpoint: activeSubModel/_uploadData are engine hooks.
 */
@_decorator.ccclass('CompactGraphics')
export class CompactGraphics extends Graphics {
  private compactMeshes: RenderingSubMesh[] = [];
  private reusableData: MeshRenderData[] = [];

  public clear(): void {
    if (!this.impl || sys.isNative) { super.clear(); return; }
    // Graphics.clear normally discards MeshRenderData and allocates two new
    // typed arrays per shape. Keep their capacity across animated redraws;
    // super.clear still resets paths, drawing flags and the model's IA ranges.
    const data = this.impl.getRenderDataList();
    for (const entry of data) this.reusableData.push(entry);
    data.length = 0;
    super.clear();
    for (const entry of this.reusableData) { entry.reset(); data.push(entry); }
    this.reusableData.length = 0;
  }

  public activeSubModel(index: number): void {
    if (!this.model || this.model.subModels.length > index) return;
    const data = this.impl?.getRenderDataList()[index];
    if (!data) return;
    // Do not call super: it allocates 2.25 MiB BEFORE a resize can shrink it.
    const device = director.root!.device;
    const vertex = device.createBuffer(new gfx.BufferInfo(
      gfx.BufferUsageBit.VERTEX | gfx.BufferUsageBit.TRANSFER_DST,
      gfx.MemoryUsageBit.DEVICE, capacity(data.vertexStart * stride), stride,
    ));
    const indices = device.createBuffer(new gfx.BufferInfo(
      gfx.BufferUsageBit.INDEX | gfx.BufferUsageBit.TRANSFER_DST,
      gfx.MemoryUsageBit.DEVICE, capacity(data.indexStart * 2), 2,
    ));
    const mesh = new RenderingSubMesh([vertex], attributes, gfx.PrimitiveMode.TRIANGLE_LIST, indices);
    mesh.subMeshIdx = 0;
    this.model.initSubModel(index, mesh, this.getMaterialInstance(0)!);
    this.compactMeshes.push(mesh);
  }

  private sizeBuffers(index: number): void {
    const data = this.impl?.getRenderDataList()[index];
    const ia = this.model?.subModels[index]?.inputAssembler;
    if (!data || !ia) return;
    const vertex = ia.vertexBuffers[0], indices = ia.indexBuffer;
    const vertexBytes = capacity(data.vertexStart * vertex.stride);
    const indexBytes = capacity(data.indexStart * 2);
    if (vertex.size < vertexBytes) vertex.resize(vertexBytes);
    if (indices && indices.size < indexBytes) indices.resize(indexBytes);
  }

  protected _uploadData(): void {
    for (let i = 0; i < (this.model?.subModels.length ?? 0); i++) this.sizeBuffers(i);
    super._uploadData();
  }

  public onDestroy(): void {
    super.onDestroy();
    for (const mesh of this.compactMeshes) mesh.destroy();
    this.compactMeshes.length = 0;
  }
}

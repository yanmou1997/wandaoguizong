import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const write=(file,data)=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
const scriptID='a07105cb-6115-4811-913f-71e6ae4d1288';
const sceneID='ca14b85e-c0a7-4878-83e6-9e8aa6522999';
function compress(uuid){const hex=uuid.replaceAll('-','');const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let result=hex.slice(0,5);for(let i=5;i<32;i+=3){const n=parseInt(hex.slice(i,i+3),16);result+=chars[n>>6]+chars[n&63];}return result;}
function meta(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.name.endsWith('.meta'))continue;if(entry.isDirectory()){if(!fs.existsSync(file+'.meta'))write(file+'.meta',{ver:'1.2.0',importer:'directory',imported:true,uuid:crypto.randomUUID(),files:[],subMetas:{},userData:{}});meta(file);}else if(file.endsWith('.ts')){if(!fs.existsSync(file+'.meta'))write(file+'.meta',{ver:'4.0.24',importer:'typescript',imported:true,uuid:entry.name==='GameApp.ts'?scriptID:crypto.randomUUID(),files:[],subMetas:{},userData:{}});}else if(file.endsWith('.png')){if(fs.existsSync(file+'.meta'))continue;const uuid=crypto.randomUUID();const buffer=fs.readFileSync(file);const w=buffer.readUInt32BE(16),h=buffer.readUInt32BE(20);write(file+'.meta',{ver:'1.0.27',importer:'image',imported:true,uuid,files:['.json','.png'],subMetas:{'f9941':{importer:'sprite-frame',uuid:uuid+'@f9941',displayName:entry.name.slice(0,-4),id:'f9941',name:'spriteFrame',ver:'1.0.12',imported:true,files:['.json'],subMetas:{},userData:{trimType:'none',trimThreshold:1,rotated:false,offsetX:0,offsetY:0,trimX:0,trimY:0,width:w,height:h,rawWidth:w,rawHeight:h,borderTop:0,borderBottom:0,borderLeft:0,borderRight:0,packable:false,pixelsToUnit:100,pivotX:0.5,pivotY:0.5,meshType:0,isUuid:true,imageUuidOrDatabaseUri:uuid+'@6c48a'}},'6c48a':{importer:'texture',uuid:uuid+'@6c48a',displayName:entry.name.slice(0,-4),id:'6c48a',name:'texture',ver:'1.0.22',imported:true,files:['.json'],subMetas:{},userData:{wrapModeS:'clamp-to-edge',wrapModeT:'clamp-to-edge',minfilter:'linear',magfilter:'linear',mipfilter:'none',anisotropy:0,isUuid:true,imageUuidOrDatabaseUri:uuid}}},userData:{type:'sprite-frame',hasAlpha:true,fixAlphaTransparencyArtifacts:false,redirect:uuid+'@f9941'}});}}}
const scene=[
 {__type__:'cc.SceneAsset',_name:'Home',_objFlags:0,__editorExtras__:{},_native:'',scene:{__id__:1}},
 {__type__:'cc.Scene',_name:'Home',_objFlags:0,__editorExtras__:{},_parent:null,_children:[{__id__:2}],_active:true,_components:[],_prefab:null,_lpos:{__type__:'cc.Vec3',x:0,y:0,z:0},_lrot:{__type__:'cc.Quat',x:0,y:0,z:0,w:1},_lscale:{__type__:'cc.Vec3',x:1,y:1,z:1},_layer:1073741824,_euler:{__type__:'cc.Vec3',x:0,y:0,z:0},autoReleaseAssets:false,_globals:{__id__:4},_id:sceneID},
 {__type__:'cc.Node',_name:'GameApp',_objFlags:0,__editorExtras__:{},_parent:{__id__:1},_children:[],_active:true,_components:[{__id__:3}],_prefab:null,_lpos:{__type__:'cc.Vec3',x:0,y:0,z:0},_lrot:{__type__:'cc.Quat',x:0,y:0,z:0,w:1},_lscale:{__type__:'cc.Vec3',x:1,y:1,z:1},_layer:1073741824,_euler:{__type__:'cc.Vec3',x:0,y:0,z:0},_id:'qingyun-app'},
 {__type__:compress(scriptID),_name:'',_objFlags:0,__editorExtras__:{},node:{__id__:2},_enabled:true,__prefab:null,_id:'qingyun-bootstrap'},
 {__type__:'cc.SceneGlobals',ambient:{__id__:5},shadows:{__id__:6},_skybox:{__id__:7},fog:{__id__:8},octree:{__id__:9},skin:{__id__:10},lightProbeInfo:{__id__:11},postSettings:{__id__:12},bakedWithStationaryMainLight:false,bakedWithHighpLightmap:false},
 {__type__:'cc.AmbientInfo',_skyColorHDR:{__type__:'cc.Vec4',x:0.2,y:0.5,z:0.8,w:0.5},_skyColorLDR:{__type__:'cc.Vec4',x:0.2,y:0.5,z:0.8,w:0.5},_skyIllumHDR:20000,_skyIllumLDR:1,_groundAlbedoHDR:{__type__:'cc.Vec4',x:0.2,y:0.2,z:0.2,w:1},_groundAlbedoLDR:{__type__:'cc.Vec4',x:0.2,y:0.2,z:0.2,w:1}},
 {__type__:'cc.ShadowsInfo',_enabled:false,_type:0,_normal:{__type__:'cc.Vec3',x:0,y:1,z:0},_distance:0,_planeBias:1,_shadowColor:{__type__:'cc.Color',r:0,g:0,b:0,a:76},_maxReceived:4,_size:{__type__:'cc.Vec2',x:512,y:512}},
 {__type__:'cc.SkyboxInfo',_enabled:false,_useHDR:false,_envmapHDR:null,_envmapLDR:null,_isRGBE:false,_applyDiffuseMap:false,_diffuseMapHDR:null,_diffuseMapLDR:null,_rotationAngle:0},
 {__type__:'cc.FogInfo',_enabled:false,_type:0,_fogColor:{__type__:'cc.Color',r:200,g:200,b:200,a:255},_fogDensity:0.3,_fogStart:0.5,_fogEnd:300,_fogAtten:5,_fogTop:1.5,_fogRange:1.2,_accurate:false},
 {__type__:'cc.OctreeInfo',_enabled:false,_minPos:{__type__:'cc.Vec3',x:-1024,y:-1024,z:-1024},_maxPos:{__type__:'cc.Vec3',x:1024,y:1024,z:1024},_depth:8},
 {__type__:'cc.SkinInfo',_enabled:false,_blurRadius:0.01,_sssIntensity:3},
 {__type__:'cc.LightProbeInfo',_giScale:1,_giSamples:1024,_bounces:2,_reduceRinging:0,_showProbe:false,_showWireframe:false,_showConvex:false,_data:null,_lightProbeSphereVolume:1},
 {__type__:'cc.PostSettingsInfo',_toneMappingType:0}
];
write('assets/scenes/Home.scene',scene);
write('assets/scenes/Home.scene.meta',{ver:'1.1.50',importer:'scene',imported:true,uuid:sceneID,files:['.json'],subMetas:{},userData:{}});
meta('assets');
for(const name of ['world','sprites','furnace']){
 const file='assets/gameplay-art/'+name+'.meta';
 if(fs.existsSync(file)){const data=JSON.parse(fs.readFileSync(file,'utf8'));data.userData={...data.userData,isBundle:true,bundleName:'art-'+name,priority:1,compressionType:{wechatgame:'subpackage'},isRemoteBundle:{}};write(file,data);}
}
for(const name of ['mountain','chime']){
 const file='assets/resources/audio/'+name+'.wav.meta';
 if(!fs.existsSync(file))write(file,{ver:'1.0.0',importer:'audio-clip',imported:true,uuid:crypto.randomUUID(),files:['.json','.wav'],subMetas:{},userData:{}});
}
write('settings/packages/project.json',{__version__:'1.0.6',general:{designResolution:{width:750,height:1334,fitWidth:true,fitHeight:false}}});
write('settings/packages/builder.json',{__version__:'1.3.6',common:{name:'qingyun-sect',mainBundleCompressionType:'merge_dep',platform:'wechatgame',scenes:[{url:'db://assets/scenes/Home.scene',uuid:sceneID}],startScene:sceneID},wechatgame:{orientation:'portrait'}});
write('settings/packages/preview.json',{__version__:'1.0.0',startScene:sceneID});
console.log('Cocos scene, settings and asset metadata created.');



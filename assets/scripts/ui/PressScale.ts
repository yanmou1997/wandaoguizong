import { Node, tween, Tween, Vec3 } from 'cc';
export function installPressScale(node: Node, activate: () => void) {
  const reset = () => { Tween.stopAllByTarget(node); tween(node).to(0.16,{scale:new Vec3(1,1,1)},{easing:'backOut'}).start(); };
  node.on(Node.EventType.TOUCH_START, () => { Tween.stopAllByTarget(node); tween(node).to(0.07,{scale:new Vec3(0.96,0.96,1)}).start(); });
  node.on(Node.EventType.TOUCH_CANCEL, reset);
  node.on(Node.EventType.TOUCH_END, () => { reset(); activate(); });
}

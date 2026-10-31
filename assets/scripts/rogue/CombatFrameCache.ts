import type {PathRun} from './PathRun';

export interface CombatJoystick {readonly x:number;readonly y:number;readonly dx:number;readonly dy:number}
interface FrameState {
 run:PathRun;revision:number;uiRevision:number;paused:boolean;status:PathRun['status'];choices:number;
 height:number;assetVersion:number;joystick:boolean;x:number;y:number;dx:number;dy:number;
}

/** Keep the already-drawn world while combat is frozen. HUD transitions stay separate. */
export class CombatFrameCache {
 private frame:FrameState|null=null;

 reset(){this.frame=null;}

 /** The callback must include both world generation and renderer.draw(). */
 update(run:PathRun|null,height:number,assetVersion:number,joystick:CombatJoystick|null,draw:()=>void):boolean {
  if(!run){this.reset();return false;}
  const old=this.frame,revision=run.revision,uiRevision=run.uiRevision,paused=run.paused,status=run.status,choices=run.choices.length;
  const hasJoystick=joystick!==null,x=joystick?.x??0,y=joystick?.y??0,dx=joystick?.dx??0,dy=joystick?.dy??0;
  if(old&&old.run===run&&old.revision===revision&&old.uiRevision===uiRevision&&old.paused===paused&&old.status===status&&old.choices===choices&&old.height===height&&old.assetVersion===assetVersion&&old.joystick===hasJoystick&&old.x===x&&old.y===y&&old.dx===dx&&old.dy===dy)return false;
  // Only commit successful draws. Snapshot scalar joystick values because the
  // touch handler mutates its existing object rather than replacing it.
  draw();
  this.frame={run,revision,uiRevision,paused,status,choices,height,assetVersion,joystick:hasJoystick,x,y,dx,dy};
  return true;
 }
}

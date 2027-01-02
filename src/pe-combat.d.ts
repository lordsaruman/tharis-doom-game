export function unlockSound():void
export function drawFrames(dx:number,dy:number):Keyframe[]
export function summonFrames(dx:number,dy:number,scale:number):Keyframe[]
export function controller(dialog:HTMLElement):{
 cancelFlight():void
 ambientResponse(kind:string,target:HTMLElement):void
 impact(audio:boolean):void
 strike(owner:HTMLElement,source:HTMLElement,target:HTMLElement,ms:number,sound:boolean,finish:()=>void):void
}

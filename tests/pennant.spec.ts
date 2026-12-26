import {test,expect} from '@playwright/test'
import {pennant} from '../scripts/forge-render.mjs'

test('Bandeira adaptável sob a esfera e dentro da moldura',()=>{
 for(const type of ['Magias','Construção']){
  let previous=0
  for(const count of [1,2,3]){
   const images=Array.from({length:count},(_,i)=>i)
   const draw=Function('flagInsignias','return '+pennant.toString())(()=>images)
   let rim:number[]=[]
   const points:number[][]=[],boxes:number[][]=[]
   const noop=()=>{}
   const ctx={ellipse:(...args:number[])=>{rim=args},save:noop,restore:noop,beginPath:noop,closePath:noop,fill:noop,stroke:noop,
    moveTo:(...p:number[])=>points.push(p),lineTo:(...p:number[])=>points.push(p),
    drawImage:(...p:number[])=>boxes.push(p)}
   draw(ctx,{type},388,772,'background')
   expect(points).toHaveLength(0)
   draw(ctx,{type},388,772,'emblems')
   expect(boxes).toHaveLength(count)
   const [[right,start],[,base],[,tip],,[left,end]]=points
   const [cx,cy,rx,ry,,a,b]=rim
   const top=cy+ry
   expect(cx+rx*Math.cos(a)).toBeCloseTo(left)
   expect(cx+rx*Math.cos(b)).toBeCloseTo(right)
   expect(cy+ry*Math.sin(a)).toBeCloseTo(end)
   expect(cy+ry*Math.sin(b)).toBeCloseTo(start)
   expect(top).toBeGreaterThan(Math.max(start,end))
   expect(right).toBeLessThan(387)
   expect(tip).toBeGreaterThan(base)
   if(previous)expect(tip-previous).toBeCloseTo(.082*388)
   previous=tip
   let bottom=top
   for(const [,x,y,w,h] of boxes){
    expect(x).toBeGreaterThan(left)
    expect(x+w).toBeLessThan(right)
    expect(y).toBeGreaterThan(bottom)
    bottom=y+h
    expect(bottom).toBeLessThan(base)
   }
  }
 }
})

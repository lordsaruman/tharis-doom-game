import {test,expect} from '@playwright/test'

// In-memory fixture only. No client code, remote storage or real currency.
function market(offers:Map<string,number>,funds:Map<string,number>){
 const history=new Map<string,{card:string,quantity:number,total:number}>()
 const stock=new Map<string,number>()
 async function buy(uid:string,card:string,quantity:number,request:string){
  if(!funds.has(uid)||!request||!Number.isSafeInteger(quantity)||quantity<1)throw Error('invalid')
  const key=JSON.stringify([uid,request]),item=JSON.stringify([uid,card])
  const prior=history.get(key)
  if(prior){
   if(prior.card!==card||prior.quantity!==quantity)throw Error('conflict')
   return prior
  }
  const total=quantity*Number(offers.get(card)),balance=funds.get(uid)!
  const next=(stock.get(item)??0)+quantity
  if(!Number.isSafeInteger(total)||total<0||balance<total||!Number.isSafeInteger(next))throw Error('denied')
  const receipt={card,quantity,total}
  funds.set(uid,balance-total)
  stock.set(item,next)
  history.set(key,receipt)
  return receipt
 }
 return {buy,history,stock}
}
test('Simulação isolada de aquisição',async()=>{
 const funds=new Map([['A',10],['B',10]])
 const {buy,history,stock}=market(new Map([['x',4]]),funds)
 const result=await Promise.allSettled([buy('A','x',2,'1'),buy('A','x',2,'1'),buy('A','x',2,'2')])
 expect(result.map(r=>r.status)).toEqual(['fulfilled','fulfilled','rejected'])
 await expect(buy('A','x',1,'1')).rejects.toThrow('conflict')
 await expect(buy('A','x',-1,'3')).rejects.toThrow()
 await expect(buy('B','y',1,'1')).rejects.toThrow()
 await expect(buy('C','x',1,'1')).rejects.toThrow()
 await buy('B','x',1,'1')
 expect([...funds.values()]).toEqual([2,6])
 expect([...stock.values()]).toEqual([2,1])
 expect(history.size).toBe(2)
})

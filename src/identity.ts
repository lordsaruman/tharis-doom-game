export type Source={id:string,version:number,enabled:boolean}
export type PlayerProfile={
 saveDeck?:(deck:import('./Preparation').Draft,slot?:number)=>Promise<number>
 loadProgress?:()=>Promise<{progress:Progress|null,creatorAvailable:boolean}>
 loadCreator?:()=>Promise<Source[]>
 avatar?:string
 role:string
 gold:string
 earned:string
 spent:string
 inventory?:Record<string,number>
 deckList?:import('./decks').Deck[]
 decks:number|null
}
export type Progress={
 xp:number
 ranking?:number
 faction?:Record<string,number>
 season?:Record<string,number>
 achievements?:Record<string,number>
 missions?:Record<string,number>
 cosmetics?:string[]
 matches?:number
 wins?:number
 history?:string[]
}
export type Account={duelToken?:()=>Promise<string>,id:string,name:string,profile?:PlayerProfile}
export interface Identity{
 register?:(email:string,password:string,name:string)=>Promise<void>
 resend?:(email:string,password:string)=>Promise<void>
 login:(email:string,password:string)=>Promise<void>
 logout:()=>Promise<void>
 observe:(report:(account:Account|null,message?:string)=>void)=>()=>void
}
export async function provider():Promise<Identity|null>{
 const response=await fetch('/identity.json',{cache:'no-store',redirect:'error'})
 if(!response.ok)throw Error()
 const config=await response.json()
 if(config.mode==='demo')return null
 if(config.mode==='firebase'){
  const {projectId,apiKey,authDomain,appId}=config
  if(!/^[a-z][a-z0-9-]{4,29}$/.test(projectId)||authDomain!==projectId+'.firebaseapp.com'||
     !/^AIza[\w-]{35}$/.test(apiKey)||!/^1:\d+:web:[a-f0-9]+$/.test(appId))throw Error()
  return (await import('./firebaseIdentity')).firebaseIdentity({projectId,apiKey,authDomain,appId},config.playerProgressionV1===true,config.playerRegistration===true)
 }
 if(config.mode!=='supabase'||typeof config.url!=='string'||
    !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||
    typeof config.publishableKey!=='string'||!/^sb_publishable_[\w-]+$/.test(config.publishableKey))throw Error()
 const {createClient}=await import('@supabase/supabase-js')
 const {auth}=createClient(config.url,config.publishableKey,{
  auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
 })
 return {
  async login(email,password){
   const {error}=await auth.signInWithPassword({email,password})
   if(error)throw error
  },
  async logout(){
   const {error}=await auth.signOut({scope:'local'})
   if(error)throw error
  },
  observe(report){
   let revision=0
   const {data}=auth.onAuthStateChange((event,session)=>{
    const current=++revision
    if(!session){report(null);return}
    setTimeout(async()=>{
     if(current!==revision)return
     try{
      const {data:{user},error}=await auth.getUser()
      if(current!==revision)return
      if(error||!user||user.id!==session.user.id||user.is_anonymous)throw Error()
      const alias=user.user_metadata?.display_name
      report({id:user.id,name:typeof alias==='string'&&alias.trim()?alias.trim().slice(0,28):'Aventureiro'})
     }catch{if(current===revision)report(null,'offline')}
    },0)
   })
   return ()=>{revision++;data.subscription.unsubscribe()}
  }
 }
}

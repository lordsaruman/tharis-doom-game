import {initializeApp,type FirebaseOptions} from 'firebase/app'
import {initializeAuth,browserSessionPersistence,onAuthStateChanged,signInWithEmailAndPassword,signOut,reload,getIdToken} from 'firebase/auth'
import {getFirestore,doc,getDoc} from 'firebase/firestore/lite'
import {decks} from './decks'
import {quantities} from './catalog'
import type {Identity} from './identity'

function avatarUrl(value:unknown){
 if(typeof value!=='string')return
 try{
  const url=new URL(value)
  if(url.protocol==='https:'&&!url.username&&!url.password)return url.href
 }catch{return}
}
function amount(value:unknown){
 if(typeof value!=='number'&&(typeof value!=='string'||!value.trim()))return '—'
 const n=Number(value)
 return Number.isFinite(n)?n.toLocaleString('pt-BR'):'—'
}
export function firebaseIdentity(options:FirebaseOptions,progressEnabled=false):Identity{
 const app=initializeApp(options,'identity-v1')
 const auth=initializeAuth(app,{persistence:browserSessionPersistence})
 const db=getFirestore(app)
 return {
  async login(email,password){await signInWithEmailAndPassword(auth,email,password)},
  logout:()=>signOut(auth),
  observe(report){
   let revision=0
   const unsubscribe=onAuthStateChanged(auth,async user=>{
    const version=++revision
    if(!user){report(null);return}
    const active=()=>version===revision&&auth.currentUser===user
    try{
     await reload(user)
     if(!active())return
     if(!user.emailVerified||user.isAnonymous){
      await signOut(auth)
      report(null,'Confirme seu e-mail no gerenciador antes de entrar.')
      return
     }
     await getIdToken(user,true)
     if(!active())return
     const snap=await getDoc(doc(db,'identityProfiles',user.uid))
     if(!active())return
     const profile=snap.data()
     if(!profile||profile.legacyId!==user.uid||!['player','collaborator','admin'].includes(profile.role)){
      await signOut(auth)
      report(null,'Não foi possível validar o vínculo do perfil. Confira sua conta no gerenciador.')
      return
     }
     const name=[user.displayName,profile.displayName,profile.display_name].find(n=>typeof n==='string'&&n.trim())
     async function request(action:'profile'|'creator'){
      if(!user||!active())throw Error()
      const token=await getIdToken(user)
      if(!active())throw Error()
      const response=await fetch('/api/profile',{method:'POST',redirect:'error',cache:'no-store',
       headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action})})
      if(!response.ok||!active())throw Error()
      const result=await response.json()
      if(!active()||result.xpEnabled!==false)throw Error()
      return result
     }
     report({id:user.uid,name:name?.trim().slice(0,28)||'Aventureiro',
      profile:{
       loadCreator:progressEnabled?async()=>{
        const {sources}=await request('creator')
        if(!Array.isArray(sources)||!sources.every(s=>typeof s?.id==='string'&&Number.isInteger(s.version)&&s.enabled===false))throw Error()
        return sources
       }:undefined,
       loadProgress:progressEnabled?async()=>{
        const result=await request('profile')
        const creatorAvailable=result.creatorAvailable===true
        const data=result.progress
        if(data===null)return {progress:null,creatorAvailable}
        if(data.uid!==user.uid||!Number.isSafeInteger(data.xp)||data.xp<0)throw Error()
        const counters=(map:unknown)=>Object.fromEntries(Object.entries(map??{}).filter(([,v])=>Number.isSafeInteger(v)&&v>=0))
        const labels=(list:unknown)=>Array.isArray(list)?list.filter(v=>typeof v==='string').slice(0,100):[]
        const count=(n:number)=>Number.isSafeInteger(n)&&n>=0?n:undefined
        return {creatorAvailable,progress:{xp:data.xp,ranking:count(data.ranking),matches:count(data.matches),wins:count(data.wins),
         faction:counters(data.faction),season:counters(data.season),missions:counters(data.missions),
         achievements:counters(data.achievements),cosmetics:labels(data.cosmetics),history:labels(data.history)}}
       }:undefined,
       inventory:quantities(profile.inventory),
       deckList:decks(profile.decks),
       avatar:avatarUrl(user.photoURL||profile.avatarUrl||profile.avatar_url||profile.profile?.avatar_url),
       role:profile.role==='admin'?'Administrador':profile.role==='collaborator'?'Colaborador':'Jogador',
       gold:amount(profile.wallet?.balance),earned:amount(profile.wallet?.total_earned),
       spent:amount(profile.wallet?.total_spent),decks:Array.isArray(profile.decks)?profile.decks.length:null
      }})
    }catch{
     if(!active())return
     await signOut(auth).catch(()=>{})
     report(null,'Não foi possível consultar o perfil. Verifique a conexão e tente novamente.')
    }
   })
   return ()=>{revision++;unsubscribe()}
  }
 }
}

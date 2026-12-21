import {useEffect,useState,type FormEvent,type ReactNode} from 'react'
import {provider,type Account} from './identity'
import './access.css'


type State='checking'|'demo'|'guest'|'login'|'player'|'offline'
const connection=provider()
export function Access({children}:{children:(account:Account|null,leave:()=>Promise<void>)=>ReactNode}){
 const [state,set]=useState<State>('checking')
 const [account,identify]=useState<Account|null>(null)
 const [error,warn]=useState('')
 const [busy,wait]=useState(false)
 useEffect(()=>{
  let active=true,revision=0,unsubscribe=()=>{}
  connection.then(client=>{
   if(!active)return
   if(!client){set('demo');return}
   const {data}=client.auth.onAuthStateChange((event,session)=>{
    const current=++revision
    if(!session){identify(null);set('login');return}
    // Let the SDK release its session lock before checking the identity remotely.
    setTimeout(async()=>{
     if(!active||current!==revision)return
     try{
      const {data:{user},error}=await client.auth.getUser()
      if(!active||current!==revision)return
      if(error||!user||user.id!==session.user.id||user.is_anonymous)throw Error()
      const alias=user.user_metadata?.display_name
      identify({id:user.id,name:typeof alias==='string'&&alias.trim()?alias.trim().slice(0,28):'Aventureiro'})
      warn('')
      set('player')
     }catch{
      if(active&&current===revision){identify(null);set('offline')}
     }
    },0)
   })
   unsubscribe=()=>data.subscription.unsubscribe()
  }).catch(()=>{if(active)set('offline')})
  return ()=>{active=false;unsubscribe()}
 },[])
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(state!=='login'||busy)return
  const form=e.currentTarget
  const password=form.querySelector<HTMLInputElement>('input[type=password]')!
  const fields=new FormData(form)
  wait(true);warn('')
  try{
   const client=await connection
   if(!client)throw Error()
   const {error}=await client.auth.signInWithPassword({
    email:String(fields.get('email')).trim(),password:String(fields.get('password'))
   })
   if(error)warn(error.status===429?'Aguarde um pouco antes de tentar novamente.':'Não foi possível entrar. Confira o e-mail e a senha.')
  }catch{warn('Falha de conexão. Tente novamente.')}
  finally{password.value='';wait(false)}
 }
 async function leave(){
  if(state==='guest'){set('demo');return}
  try{
   const client=await connection
   if(!client||(await client.auth.signOut({scope:'local'})).error)throw Error()
   identify(null);set('login')
  }catch{set('offline')}
 }
 if(state==='player'||state==='guest')return children(account,leave)
 const demo=state==='demo'
 return <section className="access" aria-label="Acesso ao Tharis Doom">
  <div className="entry">
   <div className="brand" role="img" aria-label="Tharis Doom Trading Card Game"/>
   <form onSubmit={submit} className="gate">
    <div className="ornament" aria-hidden="true">◆</div>
    <h1>Conta Tharis Doom</h1>
    {state==='checking'?<p role="status">Verificando sessão…</p>:state==='offline'?
     <><p role="alert">Não foi possível confirmar sua sessão. Verifique a conexão ou a configuração do cliente.</p>
     <button type="button" onClick={()=>location.reload()}>Tentar novamente</button></>:
     <>
      <p>{demo?'O login central ainda não está ativo. Explore o menu com dados de demonstração.':'Use a mesma conta dos serviços Tharis Doom.'}</p>
      <label>E-mail<input name="email" type="email" autoComplete="username" required disabled={demo||busy} placeholder="seu@email.com"/></label>
      <label>Senha<input name="password" type="password" autoComplete="current-password" required disabled={demo||busy} placeholder="Sua senha"/></label>
      {error&&<p role="alert">{error}</p>}
      <button type="submit" disabled={demo||busy}>{busy?'Entrando…':'Entrar'}</button>
      {demo&&<button type="button" onClick={()=>set('guest')}>Explorar demonstração</button>}
     </>}
   </form>
  </div>
 </section>
}

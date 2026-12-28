import {useEffect,useState,type FormEvent,type ReactNode} from 'react'
import {provider,type Account} from './identity'
import './access.css'


type State='checking'|'demo'|'guest'|'login'|'player'|'offline'
const connection=provider()
export function Access({children}:{children:(account:Account|null,leave:()=>Promise<void>,nickname:string)=>ReactNode}){
 const [state,set]=useState<State>('checking')
 const [account,identify]=useState<Account|null>(null)
 const [error,warn]=useState('')
 const [nickname,rename]=useState('')
 const [busy,wait]=useState(false)
 useEffect(()=>{
  let active=true,unsubscribe=()=>{}
  connection.then(client=>{
   if(!active)return
   if(!client){set('demo');return}
   unsubscribe=client.observe((player,message)=>{
    if(!active)return
    wait(false)
    identify(player)
    if(message==='offline'){set('offline');return}
    if(message||player)warn(message||'')
    set(player?'player':'login')
   })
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
   await client.login(String(fields.get('email')).trim(),String(fields.get('password')))
  }catch(e){
   wait(false)
   const reason=e as {status?:number,code?:string}
   warn(reason.status===429||reason.code==='auth/too-many-requests'?'Aguarde um pouco antes de tentar novamente.':
    reason.code==='auth/network-request-failed'?'Falha de conexão. Tente novamente.':'Não foi possível entrar. Confira o e-mail e a senha.')
  }
  finally{password.value=''}
 }
 async function leave(){
  if(state==='guest'){rename('');set('demo');return}
  try{
   const client=await connection
   if(!client)throw Error()
   await client.logout()
   identify(null);set('login')
  }catch{set('offline')}
 }
 if(state==='player'||state==='guest')return children(account,leave,nickname.trim())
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
      <p>{demo?'Teste em rede local. Entre sem senha com uma coleção de demonstração.':'Use o e-mail e a senha do gerenciador de cartas.'}</p>
      <label>E-mail<input name="email" type="email" autoComplete="username" required disabled={demo||busy} placeholder="seu@email.com"/></label>
      <label>Senha<input name="password" type="password" autoComplete="current-password" required disabled={demo||busy} placeholder="Sua senha"/></label>
      {error&&<p role="alert">{error}</p>}
      <button type="submit" disabled={demo||busy}>{busy?'Entrando…':'Entrar'}</button>
      {demo&&<>
       <label>Apelido de convidado<input maxLength={18} autoComplete="off" value={nickname} onChange={e=>rename(e.target.value)} placeholder="Seu apelido"/></label>
       <button type="button" onClick={()=>{rename(nickname.trim()||'Visitante');set('guest')}}>Entrar como convidado</button>
       <button type="button" onClick={()=>{rename('');set('guest')}}>Explorar demonstração</button>
      </>}
     </>}
   </form>
  </div>
 </section>
}

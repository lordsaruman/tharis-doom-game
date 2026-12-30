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
 const [automatic,setAutomatic]=useState(false)
 const [canRegister,enableRegistration]=useState(false)
 const [register,changeMode]=useState(false)
 const [notice,notify]=useState('')
 const [busy,wait]=useState(false)
 useEffect(()=>{
  let active=true,unsubscribe=()=>{}
  connection.then(client=>{
   if(!active)return
   if(!client){set('demo');return}
   setAutomatic(!!client.localActivation)
   enableRegistration(!!client.register&&matchMedia('(min-width:901px) and (orientation:landscape)').matches)
   unsubscribe=client.observe((player,message)=>{
    if(!active)return
    wait(false)
    if(player){changeMode(false);notify('')}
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
  const resend=(e.nativeEvent as SubmitEvent).submitter?.id==='resend'
  const fields=new FormData(form)
  wait(true);warn('');notify('')
  try{
   const client=await connection
   if(!client)throw Error()
   const email=String(fields.get('email')).trim()
   if(resend&&client.resend){
    await client.resend(email,password.value)
    notify('Se a confirmação estava pendente, confira seu e-mail.');wait(false)
   }else if(register){
    const name=String(fields.get('name')).trim()
    if(!client.register||!name){warn('Informe seu nome de jogador.');wait(false);return}
    if(password.value!==fields.get('confirm')){warn('As senhas não coincidem.');wait(false);return}
    await client.register(email,password.value,name)
    changeMode(false);wait(false)
    notify(automatic?'Confira seu e-mail. Após confirmar, entre para ativar seu perfil de jogador neste servidor.':'Confira seu e-mail e confirme o cadastro. Para jogar, o administrador precisa ativar seu perfil.')
   }else await client.login(email,password.value)
  }catch(e){
   wait(false)
   const reason=e as {status?:number,code?:string}
   warn(reason.status===429||reason.code==='auth/too-many-requests'?'Aguarde um pouco antes de tentar novamente.':
    reason.code==='auth/network-request-failed'?'Falha de conexão. Tente novamente.':
    register?(reason.code==='verification-pending'?'Conta criada. Volte para entrar e reenvie a confirmação.':reason.code==='auth/operation-not-allowed'?'O cadastro está fechado. Solicite um convite ao administrador.':
    reason.code==='auth/weak-password'?'Escolha uma senha mais forte.':'Não foi possível cadastrar. Confira os dados ou tente entrar com sua conta.'):'Não foi possível entrar. Confira o e-mail e a senha.')
  }
  finally{for(const field of form.querySelectorAll<HTMLInputElement>('input[type=password]'))field.value=''}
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
    <h1>{register?'Criar conta':'Conta Tharis Doom'}</h1>
    {state==='checking'?<p role="status">Verificando sessão…</p>:state==='offline'?
     <><p role="alert">Não foi possível confirmar sua sessão. Verifique a conexão ou a configuração do cliente.</p>
     <button type="button" onClick={()=>location.reload()}>Tentar novamente</button></>:
     <>
      <p>{register?automatic?'Confirme o e-mail e entre para ativar seu perfil de jogador automaticamente neste servidor.':'Após confirmar o e-mail, solicite a ativação do perfil ao administrador.':demo?'Teste em rede local. Entre sem senha com uma coleção de demonstração.':'Use o e-mail e a senha do gerenciador de cartas.'}</p>
      {notice&&<p role="status">{notice}</p>}
      {register&&<label>Nome de jogador<input name="name" autoComplete="nickname" maxLength={28} required disabled={busy}/></label>}
      <label>E-mail<input name="email" type="email" autoComplete="username" required disabled={demo||busy} placeholder="seu@email.com"/></label>
      <label>Senha<input name="password" type="password" autoComplete={register?'new-password':'current-password'} required disabled={demo||busy} placeholder="Sua senha"/></label>
      {register&&<label>Confirmar senha<input name="confirm" type="password" autoComplete="new-password" required disabled={busy}/></label>}
      {error&&<p role="alert">{error}</p>}
      <button type="submit" disabled={demo||busy}>{register?(busy?'Cadastrando…':'Cadastrar jogador'):busy?'Entrando…':'Entrar'}</button>
      {canRegister&&<button type="button" disabled={busy} onClick={e=>{
       e.currentTarget.form?.reset();changeMode(!register);warn('');notify('')
      }}>{register?'Voltar para entrar':'Criar conta'}</button>}
      {canRegister&&!register&&<button id="resend" type="submit" disabled={busy}>Reenviar confirmação</button>}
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

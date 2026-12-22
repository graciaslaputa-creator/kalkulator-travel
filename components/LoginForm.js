'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
export default function LoginForm({configured}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[showPassword,setShowPassword]=useState(false);
 async function submit(e){e.preventDefault();setBusy(true);setError('');const form=new FormData(e.currentTarget);try{const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:form.get('email'),password:form.get('password')})});const result=await response.json();if(!response.ok)throw new Error(result.error);window.location.assign('/');}catch(err){setError(err.message||'Login gagal.');setBusy(false);}}
 return (
  <main className="login-sky flex min-h-screen items-center justify-center p-4 lg:p-8">
   <motion.div className="login-glass grid w-full max-w-lg grid-cols-1 overflow-hidden rounded-[28px] lg:min-h-[660px] lg:max-w-6xl lg:grid-cols-2"
    initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:0.45}}>
    <motion.section aria-label="Tentang TravelDev" initial="rest" whileHover="hover"
      className="login-mesh relative m-3 mb-0 flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-white lg:mb-3 lg:p-10">
     <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight lg:text-2xl">
      <span className="grid size-9 place-items-center rounded-xl bg-cyan-200 text-lg text-sky-950 lg:size-10">
       <i className="bi bi-airplane-fill rotate-45" aria-hidden="true"/>
      </span>
      TravelDev
     </div>
     <p className="pt-2 text-xs text-sky-100 lg:hidden">Susun paket dan hitung HPP dalam satu tempat.</p>
     <motion.svg aria-hidden="true" className="absolute -right-2 top-4 hidden w-[48%] lg:block" viewBox="0 0 260 140" fill="none"
      variants={{hover:{x:5,y:-4}}}>
      <path d="M15 110C98 134 154 63 108 63C62 63 107 142 214 34" stroke="#a5f3fc" strokeOpacity=".75" strokeWidth="1.5" strokeDasharray="4 6"/>
      <circle cx="15" cy="110" r="4" fill="#a5f3fc"/>
      <circle cx="15" cy="110" r="9" stroke="#a5f3fc" strokeOpacity=".4"/>
      <motion.path fill="#cffafe" d="M206 21L245 10L232 48L224 30L206 21ZM224 30L245 10" variants={{hover:{x:7,y:-5}}}/>
     </motion.svg>
     <div className="hidden lg:block">
      <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-100/25 bg-cyan-100/10 px-3.5 py-1.5 text-xs font-medium text-cyan-100">
       <i className="bi bi-briefcase" aria-hidden="true"/>Workspace Internal TravelDev
      </span>
      <h2 className="login-pitch">Perjalanan hebat dimulai dari <span className="text-cyan-200">HPP yang jelas.</span></h2>
      <p className="max-w-sm text-[15px] leading-relaxed text-sky-100">Susun paket, hitung biaya modal hotel, ferry, golf, dan transport dalam satu tempat.</p>
     </div>
     <ol className="mt-8 hidden grid-cols-3 gap-3 lg:grid">
      {['Susun komponen paket','Hitung HPP & profit','Ekspor penawaran siap kirim'].map((step,index)=>(
       <motion.li key={step} className="rounded-2xl border border-white/15 bg-slate-950/20 p-4 text-sky-50"
        initial={{opacity:0,y:10}} animate={{opacity:1,y:0,transition:{delay:0.12+index*0.07}}}
        whileHover={{y:-5,backgroundColor:'rgba(164,243,255,0.14)',borderColor:'rgba(165,243,252,0.52)'}}>
        <span aria-hidden="true" className="flex items-center justify-between text-lg text-cyan-200">
         <i className={'bi bi-'+['layers','calculator','send'][index]}/>
         <span className="text-[11px] font-semibold tracking-widest text-sky-200">0{index+1}</span>
        </span>
        <span className="mt-4 block text-[13px] font-medium leading-snug text-balance">{step}</span>
       </motion.li>
      ))}
     </ol>
    </motion.section>
    <section className="flex flex-col justify-center px-5 py-8 text-white sm:p-8 lg:p-14">
     <form onSubmit={submit} className="mx-auto w-full max-w-sm" aria-busy={busy}>
      <h1 className="login-title">Selamat datang kembali</h1>
      <p className="mb-7 text-sm text-slate-300">Masuk ke workspace TravelDev Anda</p>
      {!configured&&<div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Aplikasi siap dikonfigurasi. Isi MONGODB_URI dan AUTH_SECRET di environment server, lalu gunakan akun internal Anda.</div>}
      <LoginField label="Email" icon="envelope" id="login-email" name="email" type="email" autoComplete="username" required maxLength={254} placeholder="nama@perusahaan.com"/>
      <LoginField label="Kata sandi" icon="lock" id="login-password" name="password" type={showPassword?'text':'password'} autoComplete="current-password" required maxLength={128} placeholder="Masukkan kata sandi">
       <motion.button type="button" whileTap={{scale:0.86}} className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-base text-slate-300 hover:text-cyan-200" aria-label={showPassword?'Sembunyikan kata sandi':'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>
        <motion.i key={String(showPassword)} initial={{opacity:0,scale:0.75}} animate={{opacity:1,scale:1}} className={'bi bi-eye'+(showPassword?'-slash':'')} aria-hidden="true"/>
       </motion.button>
      </LoginField>
      <AnimatePresence>
       {error&&<motion.p role="alert" className="login-error" initial={{opacity:0,y:-5}} animate={{opacity:1,y:0}} exit={{opacity:0}}>{error}</motion.p>}
      </AnimatePresence>
      <motion.button initial="rest" whileHover={busy||!configured?undefined:"hover"} whileTap={{scale:0.98}}
       variants={{hover:{y:-2,boxShadow:'0 8px 24px rgba(255,190,86,.22)'}}}
       className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-amber-300 py-3.5 font-bold text-slate-950 transition-colors enabled:hover:bg-amber-200 disabled:opacity-60!" disabled={busy||!configured}>
       {busy?'Memproses…':'Masuk ke workspace'}
       <motion.i variants={{hover:{x:4}}} className={'bi '+(busy?'bi-arrow-repeat animate-spin':'bi-arrow-right')} aria-hidden="true"/>
      </motion.button>
      <p className="pt-6 text-center text-xs text-slate-300">Workspace pribadi untuk tim internal travel Anda.</p>
     </form>
    </section>
   </motion.div>
  </main>
 );
}

function LoginField({label,icon,children,...input}){
 return (
  <div className="login-control">
   <label htmlFor={input.id} className="mb-2 block text-[13px] font-semibold">{label}</label>
   <div className="relative">
    <motion.input {...input} className="login-field" whileFocus={{backgroundColor:'rgba(8,21,46,0.7)',boxShadow:'0 0 0 4px rgba(103,232,249,.14)'}} transition={{duration:0.18}}/>
    <i aria-hidden="true" className={'bi bi-'+icon+' pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base'}/>
    {children}
   </div>
  </div>
 );
}

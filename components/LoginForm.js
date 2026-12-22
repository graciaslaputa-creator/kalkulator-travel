'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
export default function LoginForm({configured}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[showPassword,setShowPassword]=useState(false);
 async function submit(e){e.preventDefault();setBusy(true);setError('');const form=new FormData(e.currentTarget);try{const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:form.get('email'),password:form.get('password')})});const result=await response.json();if(!response.ok)throw new Error(result.error);window.location.assign('/');}catch(err){setError(err.message||'Login gagal.');setBusy(false);}}
 return (
  <main className="login-sky flex min-h-screen items-center justify-center p-4 lg:p-8">
   <motion.div className="grid w-full max-w-lg grid-cols-1 overflow-hidden login-glass rounded-3xl lg:min-h-[680px] lg:max-w-6xl lg:grid-cols-2"
    initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{duration:0.6}}>
    <section aria-label="Tentang TravelDev" className="login-mesh relative m-3 mb-0 flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-white lg:mb-3 lg:p-10">
     <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight lg:text-2xl">
      <span className="grid size-9 place-items-center rounded-xl bg-white text-lg text-blue-700 lg:size-10">
       <i className="bi bi-airplane-fill rotate-45" aria-hidden="true"/>
      </span>
      TravelDev
     </div>
     <p className="pt-2 text-xs text-blue-50 lg:hidden">Susun paket dan hitung HPP dalam satu tempat.</p>
     <div className="hidden lg:block">
      <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/20 px-3.5 py-1.5 text-xs font-medium backdrop-blur-md">
       <i className="bi bi-briefcase" aria-hidden="true"/>Workspace Internal TravelDev
      </span>
      <h2 className="login-pitch">Perjalanan hebat dimulai dari HPP yang jelas.</h2>
      <p className="max-w-md text-base leading-relaxed text-blue-50/90">Susun paket, hitung biaya modal hotel, ferry, golf, dan transport dalam satu tempat.</p>
     </div>
     <ol className="mt-10 hidden grid-cols-3 gap-3 lg:grid">
      {['Susun komponen paket','Hitung HPP & profit','Ekspor penawaran siap kirim'].map((step,index)=>(
       <li key={step} className={index===0
        ? 'rounded-2xl border border-white/60 bg-white/30 p-4 font-semibold text-white shadow-sm backdrop-blur-md'
        : 'rounded-2xl border border-white/20 bg-white/15 p-4 font-medium text-white/90 backdrop-blur-md'}>
        <span aria-hidden="true" className={'grid size-7 place-items-center rounded-full text-xs font-semibold text-white '+(index===0?'bg-blue-600':'bg-white/20')}>{index+1}</span>
        <span className="mt-6 block text-xs leading-snug text-balance">{step}</span>
       </li>
      ))}
     </ol>
    </section>
    <section className="flex flex-col justify-center text-white px-5 py-8 sm:p-8 lg:p-14">
     <form onSubmit={submit} className="mx-auto w-full max-w-sm" aria-busy={busy}>
      <h1 className="login-title">Selamat datang kembali</h1>
      <p className="mb-8 text-center text-sm text-blue-100">Masuk ke workspace TravelDev Anda</p>
      {!configured&&<div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Aplikasi siap dikonfigurasi. Isi MONGODB_URI dan AUTH_SECRET di environment server, lalu gunakan akun internal Anda.</div>}
      <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-blue-50">Email</label>
      <input className="login-field" id="login-email" name="email" type="email" autoComplete="username" required maxLength={254} placeholder="nama@perusahaan.com"/>
      <label htmlFor="login-password" className="mt-5 mb-1.5 block text-xs font-semibold text-blue-50">Kata sandi</label>
      <div className="relative">
       <input className="login-field pr-12!" id="login-password" name="password" type={showPassword?'text':'password'} autoComplete="current-password" required maxLength={128} placeholder="Masukkan kata sandi"/>
       <button type="button" className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-base text-blue-100 hover:text-white" aria-label={showPassword?'Sembunyikan kata sandi':'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>
        <i className={'bi bi-eye'+(showPassword?'-slash':'')} aria-hidden="true"/>
       </button>
      </div>
      {error&&<p role="alert" className="login-error">{error}</p>}
      <motion.button whileHover={{y:-2}} whileTap={{scale:0.98}} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-blue-600 py-3.5 font-semibold text-white shadow-sm transition-all enabled:hover:bg-[#1e40af] disabled:opacity-60!" disabled={busy||!configured}>
       {busy?'Memproses…':'Masuk ke workspace'}
       <i className={'bi '+(busy?'bi-hourglass-split':'bi-arrow-right')} aria-hidden="true"/>
      </motion.button>
      <p className="pt-8 text-center text-[11px] text-blue-100">Workspace pribadi untuk tim internal travel Anda.</p>
     </form>
    </section>
   </motion.div>
  </main>
 );
}

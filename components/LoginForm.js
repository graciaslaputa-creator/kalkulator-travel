'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
export default function LoginForm({configured}){
 const router = useRouter();
 const [status, setStatus] = useState('');
 const [error, setError] = useState('');
 const [showPassword, setShowPassword] = useState(false);
 const busy = Boolean(status);
 async function submit(e) {
   e.preventDefault();
   if (busy) return;
   setStatus('Sedang login…');
   setError('');
   const form = new FormData(e.currentTarget);
   try {
     const response = await fetch('/api/auth/login', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
     });
     const result = await response.json();
     if (!response.ok) throw new Error(result.error);
     setStatus('Membuka kalkulator…');
     router.replace('/');
   } catch (err) {
     setError(err.message || 'Login gagal.');
     setStatus('');
   }
 }
 return (
  <main className="login-sky flex min-h-dvh items-center justify-center p-4 lg:p-8">
   <motion.div className="login-glass grid w-full max-w-lg grid-cols-1 overflow-hidden rounded-[28px] lg:min-h-[660px] lg:max-w-6xl lg:grid-cols-2"
    initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:0.45}}>
    <motion.section aria-label="Tentang TravelDev" initial="rest" whileHover="hover"
      className="login-mesh relative m-3 mb-0 flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-white lg:mb-3 lg:p-10">
     <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight lg:text-2xl">
      <span className="grid size-9 place-items-center rounded-xl login-logo text-lg lg:size-10">
       <i className="bi bi-airplane-fill rotate-45" aria-hidden="true"/>
      </span>
      TravelDev
     </div>
     <p className="pt-2 text-xs login-inverse-muted lg:hidden">Susun paket dan hitung HPP.</p>
     <motion.svg aria-hidden="true" className="login-route absolute right-6 top-7 w-[42%]" viewBox="0 0 260 140" fill="none" color="currentColor"
      variants={{hover:{x:5,y:-4}}}>
      <path d="M15 110C98 134 154 63 108 63C62 63 107 142 214 34" stroke="currentColor" strokeOpacity=".75" strokeWidth="1.5" strokeDasharray="4 6"/>
      <circle cx="15" cy="110" r="4" fill="currentColor"/>
      <circle cx="15" cy="110" r="9" stroke="currentColor" strokeOpacity=".4"/>
      <motion.g variants={{hover:{x:7,y:-5}}}>
       <path fill="currentColor" transform="translate(228 25) rotate(45)" d="M0-21 Q4-20 4-11 V-5 L18 5 V9 L4 5 L3 14 L9 19 V21 L0 19 L-9 21 V19 L-3 14 L-4 5 L-18 9 V5 L-4-5 V-11 Q-4-20 0-21"/>
      </motion.g>
     </motion.svg>
     <div className="hidden lg:block">
      <span className="mb-5 inline-flex items-center gap-2 rounded-full login-chip px-3.5 py-1.5 text-xs font-medium">
       <i className="bi bi-briefcase" aria-hidden="true"/>Workspace Internal TravelDev
      </span>
      <h2 className="login-pitch">Perjalanan hebat<br/>dimulai dari<br/><span>HPP yang jelas.</span></h2>
      <p className="max-w-sm text-[15px] leading-relaxed login-inverse-muted">Susun paket, hitung biaya modal hotel, ferry, golf, dan transport dalam satu tempat.</p>
     </div>
     <ol className="mt-8 hidden grid-cols-3 gap-3 lg:grid">
      {['Susun komponen paket','Hitung HPP & profit','Ekspor penawaran siap kirim'].map((step,index)=>(
       <motion.li key={step} className="login-step rounded-2xl p-4"
        initial={{opacity:0,y:10}} animate={{opacity:1,y:0,transition:{delay:0.12+index*0.07}}}
        whileHover={{y:-4}}>
        <span aria-hidden="true" className="flex items-center justify-between text-lg">
         <i className={'bi bi-'+['layers','calculator','send'][index]}/>
         <span className="text-[11px] font-semibold tracking-widest login-inverse-muted">0{index+1}</span>
        </span>
        <span className="mt-4 block text-[13px] font-medium leading-snug text-balance">{step}</span>
       </motion.li>
      ))}
     </ol>
    </motion.section>
    <section className="login-panel flex min-w-0 flex-col justify-center px-5 py-8 sm:p-8 lg:p-14">
     <form onSubmit={submit} className="mx-auto min-w-0 w-full max-w-sm" aria-busy={busy}>
      <h1 className="login-title">Selamat datang kembali</h1>
      <p className="login-intro mb-7 text-sm login-muted">Gunakan email dan kata sandi akun TravelDev Anda.</p>
      {!configured&&<div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Aplikasi siap dikonfigurasi. Isi MONGODB_URI dan AUTH_SECRET di environment server, lalu gunakan akun internal Anda.</div>}
      <LoginField label="Email" icon="envelope" id="login-email" name="email" type="email" enterKeyHint="next" autoComplete="username" required maxLength={254} placeholder="nama@perusahaan.com"/>
      <LoginField label="Kata sandi" icon="lock" id="login-password" name="password" enterKeyHint="go" type={showPassword?'text':'password'} autoComplete="current-password" required maxLength={128} placeholder="Masukkan kata sandi">
       <motion.button type="button" whileTap={{scale:0.86}} className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-base login-eye" aria-label={showPassword?'Sembunyikan kata sandi':'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>
        <motion.i key={String(showPassword)} initial={{opacity:0,scale:0.75}} animate={{opacity:1,scale:1}} className={'bi bi-eye'+(showPassword?'-slash':'')} aria-hidden="true"/>
       </motion.button>
      </LoginField>
      <AnimatePresence>
       {error&&<motion.p role="alert" className="login-error" initial={{opacity:0,y:-5}} animate={{opacity:1,y:0}} exit={{opacity:0}}>{error}</motion.p>}
      </AnimatePresence>
      <motion.button initial="rest" whileHover={busy||!configured?undefined:"hover"} whileTap={{scale:0.98}}
       variants={{hover:{y:-2}}}
       className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl login-submit py-3.5 font-semibold disabled:opacity-60!" disabled={busy||!configured}>
       {busy
        ? <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"/>
        : <motion.i variants={{hover:{x:2}}} className="bi bi-box-arrow-in-right text-lg leading-none" aria-hidden="true"/>}
       <span aria-live="polite">{status || 'Login'}</span>
      </motion.button>
      <p className="login-note pt-6 text-center text-xs login-muted"><i className="bi bi-shield-lock mr-1.5" aria-hidden="true"/>Workspace pribadi untuk tim internal travel Anda.</p>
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
    <motion.input {...input} className="login-field" whileFocus={{scale:1.008}} transition={{duration:0.18}}/>
    <i aria-hidden="true" className={'bi bi-'+icon+' pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base'}/>
    {children}
   </div>
  </div>
 );
}

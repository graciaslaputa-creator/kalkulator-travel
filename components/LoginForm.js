'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
export default function LoginForm({configured}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[showPassword,setShowPassword]=useState(false);
 async function submit(e){e.preventDefault();setBusy(true);setError('');const form=new FormData(e.currentTarget);try{const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:form.get('email'),password:form.get('password')})});const result=await response.json();if(!response.ok)throw new Error(result.error);window.location.assign('/');}catch(err){setError(err.message||'Login gagal.');setBusy(false);}}
 return <main className="login-shell">
 <motion.div className="login-window" initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{duration:0.6}}>
  <section className="login-panel">
   <div className="brand login-brand"><span className="brand-mark"><i className="bi bi-airplane" aria-hidden="true"/></span>Travel<span>Dev</span></div>
   <form onSubmit={submit} className="login-form" aria-busy={busy}>
    <span className="eyebrow">YOUR NEXT JOURNEY STARTS HERE</span>
    <h1>Selamat datang<br/>kembali.</h1><p>Masuk dan wujudkan perjalanan berikutnya.</p>
    {!configured&&<div className="notice">Aplikasi siap dikonfigurasi. Isi MONGODB_URI dan AUTH_SECRET di environment server, lalu gunakan akun internal Anda.</div>}
    <label htmlFor="login-email">Email</label><div className="login-input"><i className="bi bi-envelope" aria-hidden="true"/><input id="login-email" name="email" type="email" autoComplete="username" required maxLength={254} placeholder="nama@perusahaan.com"/></div>
    <label htmlFor="login-password">Kata sandi</label><div className="login-input"><i className="bi bi-lock" aria-hidden="true"/><input id="login-password" name="password" type={showPassword?'text':'password'} autoComplete="current-password" required maxLength={128} placeholder="Masukkan kata sandi"/><button type="button" className="password-toggle" aria-label={showPassword?'Sembunyikan kata sandi':'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}><i className={'bi bi-eye'+(showPassword?'-slash':'')} aria-hidden="true"/></button></div>
    {error&&<p role="alert" className="error-text">{error}</p>}
    <motion.button whileHover={{y:-2}} whileTap={{scale:0.98}} className="button primary login-submit" disabled={busy||!configured}>{busy?'Memproses…':'Masuk ke workspace'}<i className={'bi '+(busy?'bi-hourglass-split':'bi-arrow-right')} aria-hidden="true"/></motion.button>
    <div className="login-security"><i className="bi bi-shield-check" aria-hidden="true"/><span>Workspace pribadi untuk tim travel Anda.</span></div>
   </form>
   <div className="login-footer">Travel Dev <span>by hardika.pinanta</span></div>
  </section>
  <section className="login-story" aria-label="Tentang Travel Dev">
   <div className="story-orbit orbit-one"/><div className="story-orbit orbit-two"/>
   <div className="story-copy"><span className="story-pill"><i className="bi bi-compass" aria-hidden="true"/> MADE FOR YOUR NEXT DESTINATION</span><h2>Perjalanan hebat.<br/>Dimulai dari rencana<br/><span>yang lebih baik.</span></h2><p>Susun paket, hitung biaya, dan siapkan penawaran.<br/>Semuanya dalam satu workspace.</p></div>
   <div className="preview-scene" aria-hidden="true">
    <motion.div className="floating-note" initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:0.5,duration:0.6}}><span className="note-icon"><i className="bi bi-check2"/></span><div>Semua detail, satu tempat.<small>Dari rencana menjadi perjalanan.</small></div></motion.div>
    <div className="preview-device"><div className="preview-toolbar"><span className="preview-dots">● ● ●</span><span>Travel Dev / Workspace</span><i className="bi bi-person-circle"/></div><div className="preview-body"><div className="preview-sidebar"><i className="bi bi-airplane"/><i className="bi bi-grid"/><i className="bi bi-folder2"/><i className="bi bi-gear"/></div><div className="preview-content"><small>LET’S PLAN SOMETHING GREAT</small><h3>Perjalanan berikutnya.</h3><div className="preview-trip"><span><i className="bi bi-geo-alt"/> Batam, Indonesia</span><b>Golf & Leisure</b><small>3 hari · 2 malam · 12 pax</small><div className="trip-route"><i className="bi bi-geo-alt-fill"/><span/><i className="bi bi-airplane"/><span/><i className="bi bi-flag-fill"/></div></div><div className="preview-tiles"><div><i className="bi bi-building"/><span>Hotel</span><small>Stay in comfort</small></div><div><i className="bi bi-bus-front"/><span>Transport</span><small>Explore freely</small></div><div><i className="bi bi-flag"/><span>Golf</span><small>Enjoy the green</small></div></div><div className="preview-bottom"><span>Rencana tersusun rapi</span><b>Siap melangkah <i className="bi bi-arrow-up-right"/></b></div></div></div></div>
   </div>
   <div className="story-bottom"><span>PLAN WITH CLARITY. TRAVEL WITH CONFIDENCE.</span><div className="story-pagination"><b/><span/><span/></div></div>
  </section>
 </motion.div></main>;
}

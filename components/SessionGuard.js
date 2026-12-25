'use client';
import { useEffect, useRef, useState } from 'react';
import { idleMs, warningMs } from '../lib/session.js';

export default function SessionGuard({ user, expire, logout, T, dirty }) {
  const dialog = useRef(null);
  const resume = useRef(null);
  const [seconds, setSeconds] = useState(null);
  const [absolute, setAbsolute] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let offset = user.serverTime - Date.now();
    let deadline = user.idleAt;
    let lastSent = 0, lastInput = 0, lastCheck = Date.now();
    let pending, stopped = false;
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('travel-' + user.id) : null;
    if (channel) channel.onmessage = ({ data }) => {
      if (data === 'logout') expire();
      else if (Number.isFinite(data)) deadline = Math.max(deadline, data);
      tick();
    };

    async function sync(touch) {
      lastCheck = Date.now();
      if (touch) {
        clearTimeout(pending);
        lastSent = lastCheck;
      }
      try {
        const response = await fetch('/api/auth/activity', {
          method: touch ? 'POST' : 'GET',
          headers: { 'X-Workspace-User': user.id, 'Content-Type': 'application/json' },
          body: touch ? JSON.stringify({ age: Math.max(0, lastSent - lastInput) }) : undefined,
          keepalive: touch,
        });
        if (stopped) return;
        if (response.status === 401) return expire();
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (stopped) return;
        offset = data.serverTime - Date.now();
        deadline = Math.max(deadline, data.idleAt);
        if (touch) channel?.postMessage(deadline);
        setFailed(false);
        tick();
      } catch {
        if (!stopped) setFailed(true);
      }
    }
    function tick() {
      const end = Math.min(user.expiresAt, deadline);
      const remaining = end - (Date.now() + offset);
      if (remaining <= 0) return expire();
      if (Date.now() - lastCheck >= 30_000 && !document.hidden) sync(false);
      setAbsolute(end === user.expiresAt);
      setSeconds(remaining <= warningMs ? Math.ceil(remaining / 1000) : null);
    }
    function activity(event) {
      if (!event.isTrusted || document.hidden || dialog.current.open) return;
      lastInput = Date.now();
      const remaining = Math.min(deadline, user.expiresAt) - (lastInput + offset);
      if (remaining <= 0) return expire();
      clearTimeout(pending);
      // Send a trailing update for the last input without extending idle time by the delay.
      const wait = 15_000 - (lastInput - lastSent);
      if (wait <= 0 || remaining <= warningMs) sync(true);
      else pending = setTimeout(() => sync(true), wait);
    }
    function visibility() {
      if (document.hidden && lastInput > lastSent) sync(true);
      if (!document.hidden) { tick(); sync(false); }
    }
    resume.current = () => { lastInput = Date.now(); sync(true); };
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove', 'input'];
    events.forEach(name => window.addEventListener(name, activity, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pageshow', visibility);
    const timer = setInterval(tick, 1000);
    tick();
    return () => {
      stopped = true;
      clearTimeout(pending);
      clearInterval(timer);
      channel?.close();
      events.forEach(name => window.removeEventListener(name, activity, true));
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pageshow', visibility);
    };
  }, [user, expire]);

  useEffect(() => {
    if (seconds === null) dialog.current.close();
    else if (!dialog.current.open) dialog.current.showModal();
  }, [seconds]);

  return <dialog className="td-dialog" ref={dialog} aria-labelledby="idle-title" onCancel={e => e.preventDefault()}>
    <h2 id="idle-title">{T('Sesi akan berakhir', 'Session expiring')}</h2>
    <p className="my-3">{absolute ? T('Batas 8 jam hampir tercapai.', 'Almost at the 8-hour limit.') :
      T('Tidak ada aktivitas selama 4 menit.', 'No activity for 4 minutes.')}</p>
    <p className="mb-4">{T('Keluar otomatis dalam', 'Signing out in')} <b>{seconds} {T('detik', 'seconds')}</b></p>
    {dirty && <p className="mb-3 text-amber-800">{T('Ada perubahan belum tersimpan.', 'Some changes are unsaved.')}</p>}
    {failed && <p role="alert">{T('Periksa koneksi Anda.', 'Check your connection.')}</p>}
    <div className="grid gap-2">
      {!absolute && <button className="button primary" onClick={() => resume.current()}>{T('Lanjutkan sesi', 'Stay signed in')}</button>}
      <button className="button" onClick={logout}>{T('Keluar sekarang', 'Sign out now')}</button>
    </div>
  </dialog>;
}

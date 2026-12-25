'use client';
import { useEffect, useState } from 'react';
import { calculate, formatMoney, quoteText, description } from '../lib/calculator.js';

export default function AdminPanel({ user, api, T, lang }) {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(0);
  const [tab, setTab] = useState('accounts');
  const [edit, setEdit] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const date = value => new Date(value).toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB',
    { dateStyle: 'medium', timeStyle: 'short' });

  async function run(task) {
    setBusy(true);
    setError('');
    setNotice('');
    try { await task(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function load(index) {
    setData(await api('/api/admin?page=' + index));
    setPage(index);
    setPreview(null);
  }
  useEffect(() => { run(() => load(0)); }, []);

  function update(command) {
    run(async () => {
      await api('/api/admin', { method: 'POST', body: JSON.stringify(command) });
      setEdit(null);
      setNotice(T('Perubahan akun tersimpan.', 'Account updated.'));
      await load(page);
    });
  }

  return <>
    <section className="card">
      <div className="section-heading">
        <h1>{T('Admin tim', 'Team admin')}</h1>
        <button className="button" disabled={busy} onClick={() => run(() => load(page))}>
          <i className="bi bi-arrow-clockwise" /> {T('Muat ulang', 'Refresh')}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {Object.entries({ accounts: T('Akun', 'Accounts'), drafts: T('Draft tim', 'Team drafts'),
          activity: T('Aktivitas', 'Activity') }).map(([key, label]) =>
          <button key={key} className={'button' + (key === tab ? ' primary' : '')} disabled={busy}
            aria-pressed={key === tab} onClick={() => {
              setTab(key); setEdit(null); setPreview(null); setNotice(''); setError('');
            }}>{label}</button>)}
      </div>
      {busy && <p role="status">{T('Memproses…', 'Processing…')}</p>}
      {error && <p role="alert" className="notice error">{error}</p>}
      {notice && <p role="status" className="notice success">{notice}</p>}
    </section>
    {data && tab === 'accounts' && <section className="card">
      <div className="section-heading">
        <h2>{T('Anggota tim', 'Team members')} ({data.users.length})</h2>
        {!edit && <button className="button primary" disabled={busy} onClick={() => setEdit({})}>
          + {T('Tambah Staff', 'Add staff')}</button>}
      </div>
      {edit && <form className="grid gap-3 rounded-xl bg-slate-50 p-4" onSubmit={event => {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        update(edit._id ? { action: 'reset', id: edit._id, password: fields.password } : { action: 'create', ...fields });
      }}>
        <h3>{edit._id ? T('Reset kata sandi', 'Reset password') + ' · ' + edit.email : T('Staff baru', 'New staff')}</h3>
        {!edit._id && <>
          <label className="field"><span>{T('Nama', 'Name')}</span><input name="name" required maxLength={100} /></label>
          <label className="field"><span>Email</span><input name="email" type="email" required maxLength={254} /></label>
        </>}
        <label className="field"><span>{T('Kata sandi baru (minimal 12 karakter)', 'New password (12 characters minimum)')}</span>
          <input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></label>
        <div className="flex flex-wrap gap-2">
          <button className="button primary" disabled={busy}>{T('Simpan', 'Save')}</button>
          <button type="button" className="button" disabled={busy} onClick={() => setEdit(null)}>{T('Batal', 'Cancel')}</button>
        </div>
      </form>}
      {data.users.map(account => <div key={account._id} className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 py-3">
        <div className="min-w-0 break-words"><strong>{account.name}</strong> · {account._id === user.id ? 'Admin' : 'Staff'}
          {account.disabled && <b className="text-red-700"> · {T('Nonaktif', 'Disabled')}</b>}
          <small className="block text-slate-600">{account.email}</small>
        </div>
        {account._id !== user.id && !edit && <div className="flex flex-wrap gap-2">
          <button className="button" disabled={busy} onClick={() => setEdit(account)}>{T('Reset kata sandi', 'Reset password')}</button>
          <button className={account.disabled ? 'button' : 'button danger'} disabled={busy} onClick={() => {
            if (window.confirm((account.disabled ? T('Aktifkan ', 'Enable ') : T('Nonaktifkan ', 'Disable ')) + account.email + '?'))
              update({ action: 'status', id: account._id, disabled: !account.disabled });
          }}>{account.disabled ? T('Aktifkan', 'Enable') : T('Nonaktifkan', 'Disable')}</button>
        </div>}
      </div>)}
    </section>}
    {data && tab === 'drafts' && <section className="card">
      <h2>{T('Draft tim · hanya baca', 'Team drafts · read only')}</h2>
      {preview ? <>
        <button className="td-back" onClick={() => setPreview(null)}>← {T('Kembali', 'Back')}</button>
        <DraftPreview draft={preview} lang={lang} />
      </> : <>
        {!data.drafts.length && <p>{T('Belum ada draft.', 'No drafts yet.')}</p>}
        {data.drafts.map(doc => <button className="grid gap-1 border-t border-slate-100 py-3 text-left break-words hover:text-blue-700"
          key={doc._id} disabled={busy} onClick={() => run(async () => {
            setPreview((await api('/api/admin?draft=' + doc._id)).data);
          })}>
          <strong>{doc.data.title || T('Tanpa judul', 'Untitled')} · {doc.data.client || '—'}</strong>
          <small>{data.users.find(item => item._id === doc.ownerId)?.name} · {date(doc.updatedAt)}</small>
        </button>)}
        <div className="flex gap-2">
          <button className="button" disabled={!page || busy} onClick={() => run(() => load(page - 1))}>{T('Sebelumnya', 'Previous')}</button>
          <button className="button" disabled={!data.more || busy} onClick={() => run(() => load(page + 1))}>{T('Berikutnya', 'Next')}</button>
        </div>
      </>}
    </section>}
    {data && tab === 'activity' && <section className="card">
      <h2>{T('100 aktivitas terakhir', 'Last 100 events')}</h2>
      {data.activity.map(event => <div key={event._id} className="break-words border-t border-slate-100 py-2">
        <small>{date(event.at)} · {event.actor}</small>
        <p><strong>{event.action}</strong> {event.target}</p>
      </div>)}
    </section>}
  </>;
}

function DraftPreview({ draft, lang }) {
  const result = calculate(draft);
  return <div className="grid gap-3 break-words">
    <h3>HPP · {formatMoney(result.cost, 'IDR', lang)}</h3>
    {result.rows.map(row => <p key={row.id}>{description(row, lang)} · {formatMoney(row.cost, 'IDR', lang)}
      <small className="block">{row.notes}</small></p>)}
    <p className="whitespace-pre-wrap border-t border-slate-200 pt-4">{quoteText(draft, 'detail', lang)}</p>
  </div>;
}

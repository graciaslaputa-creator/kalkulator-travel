'use client';
import AdminPanel from './AdminPanel.js';
import SessionGuard from './SessionGuard.js';
import { useState,useEffect,useRef,useCallback } from 'react';
import MotionProvider from './MotionProvider.js';
import { migrateDraft } from '../lib/migrations.js';
import ItemCard,{Field} from './ItemCard.js';
import { newDraft,newItem,draftSchema,pricingSchema } from '../lib/schema.js';
import { calculate,formatMoney,quoteText,labels,description,formula,tr,usesComponentMargins } from '../lib/calculator.js';
import ServiceIcon from './ServiceIcon.js';
export default function Workspace({user}){
 const [defaults, setDefaults] = useState(user.pricingDefaults);
 const emptyPackage = () => ({ ...newDraft(), ...defaults });
 const [draft,setDraft]=useState(()=>emptyPackage()),[id,setId]=useState(null),[version,setVersion]=useState(0),[saved,setSaved]=useState(()=>JSON.stringify(emptyPackage())),[lang,setLang]=useState('id'),[view,setView]=useState('editor'),[list,setList]=useState([]),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[mode,setMode]=useState('summary'),[search,setSearch]=useState('');
 const quoteRef=useRef(null),T=(a,b)=>tr(lang,a,b),result=calculate(draft),dirty=JSON.stringify(draft)!==saved,validInput=draftSchema.safeParse(draft).success;
 useEffect(()=>{document.documentElement.lang=lang;},[lang]);
 useEffect(()=>{function warn(event){if(dirty&&!leaving.current){event.preventDefault();event.returnValue='';}}window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
 const leaving = useRef(false);
 const failedDraft = useRef(null);
 const saving = useRef(false);
 const expire = useCallback(() => {
   if (leaving.current) return;
   leaving.current = true;
   document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
   document.body.style.visibility = 'hidden';
   window.location.replace('/login');
 }, []);
 async function api(url,options={}){const response=await fetch(url,{...options,headers:{'Content-Type':'application/json',...options.headers,'X-Workspace-User':user.id}});
 if(response.status===401) expire();
 const body=await response.json();if(!response.ok)throw new Error(body.error||T('Permintaan gagal.','Request failed.'));return body;}
 function change(key,value){setDraft(current=>({...current,[key]:value}));setMessage('');}
 async function saveDefaults() {
   setBusy(true);
   setError('');
   setMessage('');
   try {
     const settings = pricingSchema.parse(draft);
     const response = await api('/api/pricing', { method: 'PUT', body: JSON.stringify(settings) });
     setDefaults(response.pricingDefaults);
     setMessage(T('Pengaturan harga tersimpan untuk paket baru.', 'Pricing saved for new packages.'));
   } catch (err) {
     setError(err.message);
   } finally {
     setBusy(false);
   }
 }
 function canLeave(){return !dirty||window.confirm(T('Ada perubahan belum disimpan. Lanjutkan tanpa menyimpan?','Unsaved changes will be lost. Continue?'));}
 async function refreshList(){setLoading(true);try{setList((await api('/api/drafts')).drafts);}catch(err){setError(err.message);}finally{setLoading(false);}}
 async function showDrafts(){setView('drafts');setError('');await refreshList();}
 async function save(automatic = false) {
   if (saving.current || leaving.current) return;
   saving.current = true;
   setBusy(true);
   if (!automatic) { setError(''); setMessage(''); }
   try {
     const parsed = draftSchema.safeParse(draft);
     if (!parsed.success) throw new Error(T('Periksa angka dan tanggal.', 'Check numbers and dates.'));
     const body = await api(id ? '/api/drafts/' + id : '/api/drafts', {
       method: id ? 'PUT' : 'POST',
       body: JSON.stringify(id ? { data: parsed.data, version } : parsed.data),
     });
     setId(body.draft._id);
     setVersion(body.draft.version);
     setSaved(JSON.stringify(draft));
     if (failedDraft.current) setError('');
     failedDraft.current = null;
     if (!automatic) setMessage(T('Draft tersimpan ke akun Anda.', 'Draft saved to your account.'));
   } catch (err) {
     failedDraft.current = draft;
     setError(err.message);
   } finally {
     saving.current = false;
     setBusy(false);
   }
 }
 useEffect(() => {
   if (!dirty || busy || !validInput || failedDraft.current === draft) return;
   const timer = setTimeout(() => save(true), 2000);
   return () => clearTimeout(timer);
 }, [dirty, busy, validInput, draft, id, version]);
 async function openDraft(docId){if(!canLeave())return;setBusy(true);setError('');try{const doc=(await api('/api/drafts/'+docId)).draft;const data=migrateDraft(doc.data);setDraft(data);setSaved(JSON.stringify(data));setId(doc._id);setVersion(doc.version);setView('editor');setMessage(T('Draft berhasil dimuat.','Draft loaded.'));}catch(err){setError(err.message);}finally{setBusy(false);}}
 function fresh(){if(!canLeave())return;const next=emptyPackage();next.preparedBy=user.name||'';setDraft(next);setSaved(JSON.stringify(next));setId(null);setVersion(0);setView('editor');setError('');setMessage('');}
 function add(type){const item=newItem(type);if('pax'in item)item.pax=draft.pax??1;if(type==='transport')item.days=draft.days??1;setDraft(d=>({...d,items:[...d.items,item]}));}
 async function removeDraft(doc){if(!window.confirm(T('Hapus draft ini secara permanen?','Permanently delete this draft?')))return;setBusy(true);try{await api('/api/drafts/'+doc._id,{method:'DELETE'});if(id===doc._id){const next=emptyPackage();setDraft(next);setSaved(JSON.stringify(next));setId(null);setVersion(0);}await refreshList();}catch(err){setError(err.message);}finally{setBusy(false);}}
 async function copy(){try{await navigator.clipboard.writeText(quoteText(draft,mode,lang));setMessage(T('Penawaran disalin.','Quotation copied.'));}catch{quoteRef.current?.focus();quoteRef.current?.select();setMessage(T('Tekan Ctrl+C / Command+C untuk menyalin teks yang dipilih.','Press Ctrl+C / Command+C to copy the selected text.'));}}
 async function exportFile(type){setBusy(true);setError('');try{if(!draftSchema.safeParse(draft).success)throw new Error(T('Periksa angka dan tanggal sebelum export.','Check numbers and dates before export.'));const module=await import('../lib/exports.js');await module[type](draft,lang);setMessage(T('File export disiapkan.','Export file prepared.'));}catch(err){setError(err.message||T('Export gagal.','Export failed.'));}finally{setBusy(false);}}
 async function logout(){if(!canLeave())return;setBusy(true);try{await api('/api/auth/logout',{method:'POST'});if(typeof BroadcastChannel==='function'){
 const channel=new BroadcastChannel('travel-'+user.id);channel.postMessage('logout');channel.close();
 }expire();}catch(err){setError(err.message);setBusy(false);}}
 const selectedList=list.filter(d=>(d.data.title+' '+d.data.client).toLowerCase().includes(search.toLowerCase()));
  const drawer = useRef(null),
    actions = useRef(null);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState(false);
  useEffect(() => {
    refreshList();
  }, [version, id]);
  const categories = Object.keys(labels[lang]).map((type) => {
    const rows = result.rows.filter((row) => row.type === type);
    return {
      type,
      name: labels[lang][type],
      count: rows.length,
      cost: formatMoney(
        rows.reduce((sum, row) => sum + row.cost, 0),
        'IDR',
        lang,
      ),
      missing: rows.some((row) => row.incomplete),
    };
  });
  const price = formatMoney(result.perPax, draft.currency, lang);
  const status = dirty ? T('Belum disimpan', 'Unsaved') : id ? T('Tersimpan', 'Saved') : T('Paket baru', 'New package');
  function jump(anchor) {
    drawer.current?.close();
    setView('editor');
    requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView({ block: 'start' }));
  }
  function drafts(recent = false) {
    drawer.current?.close();
    setHistory(recent);
    setSearch('');
    showDrafts();
    window.scrollTo(0, 0);
  }
  async function loadPackage(docId) {
    await openDraft(docId);
    window.scrollTo(0, 0);
  }
  const navigation = [
    ['calculator', T('Kalkulator paket', 'Package calculator'), () => jump('calculator'), view === 'editor'],
    ['folder2-open', T('Draft saya', 'My drafts'), () => drafts(), view === 'drafts' && !history],
    ['clock-history', T('Riwayat', 'History'), () => drafts(true), view === 'drafts' && history],
    ['sliders', T('Pengaturan', 'Settings'), () => jump('pricing')],
  ];
  if (user.admin) navigation.push(['people', T('Admin tim', 'Team admin'), () => {
    drawer.current?.close();
    setView('admin');
    setError('');
    setMessage('');
    window.scrollTo(0, 0);
  }, view === 'admin']);
  const sidebar = (
    <nav className="td-sidebar">
      <div className="td-brand">
        <Icon name="airplane-fill" className="rotate-45 text-blue-700" />
        TravelDev
        <CloseButton label={T('Tutup menu', 'Close menu')} onClick={() => drawer.current.close()} />
      </div>
      <button
        className="button primary my-6"
        disabled={busy}
        onClick={() => {
          drawer.current?.close();
          fresh();
          window.scrollTo(0, 0);
        }}
      >
        <Icon name="plus-lg" />
        {T('Paket baru', 'New package')}
      </button>
      <span className="td-caption mb-2 pl-3">Workspace</span>
      {navigation.map(([icon, label, click, active]) => (
        <button key={icon} className="td-link" aria-current={active ? 'page' : undefined} onClick={click}>
          <Icon name={icon} />
          {label}
        </button>
      ))}
      <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-5">
        <span className="td-avatar">{(user.name || user.email).slice(0, 2).toUpperCase()}</span>
        <div className="min-w-0">
          <strong className="block truncate">{user.name || 'Travel team'}</strong>
          <small className="block truncate text-slate-500" title={user.email}>
            {user.email}
          </small>
        </div>
      </div>
      <button className="td-link mt-2" disabled={busy} onClick={logout}>
        <Icon name="box-arrow-right" />
        {T('Keluar', 'Sign out')}
      </button>
    </nav>
  );
  function draftTable(rows) {
    return loading ? (
      <p className="hint">{T('Memuat draft…', 'Loading drafts…')}</p>
    ) : !rows.length ? (
      <p className="hint">{T('Tidak ada draft untuk ditampilkan.', 'No drafts to display.')}</p>
    ) : (
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>{T('Nama paket', 'Package')}</th>
              <th>{T('Terakhir diubah', 'Last updated')}</th>
              <th>Pax</th>
              <th>{T('Aksi', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((doc) => (
              <tr key={doc._id}>
                <td>
                  <button
                    className="block max-w-48 truncate text-left font-semibold hover:text-blue-700"
                    disabled={busy}
                    onClick={() => loadPackage(doc._id)}
                  >
                    {doc.data.title || T('Paket tanpa judul', 'Untitled package')}
                  </button>
                  <small>
                    {doc.data.client || '—'} · {formatMoney(doc.totals.sell, doc.totals.currency, lang)}
                  </small>
                </td>
                <td>
                  {new Date(doc.updatedAt).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                  <small className={doc.status === 'draft' ? 'text-amber-700' : 'text-emerald-600'}>
                    {doc.status === 'draft' ? 'Draft' : T('Harga lengkap', 'Priced')}
                  </small>
                </td>
                <td>{doc.data.pax ?? '—'}</td>
                <td>
                  <button
                    className="icon-button"
                    aria-label={T('Aksi draft', 'Draft actions') + ' ' + doc.data.title}
                    disabled={busy}
                    onClick={() => {
                      setSelected(doc);
                      actions.current.showModal();
                    }}
                  >
                    <Icon name="three-dots" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const exportButtons = (
    <div className="flex flex-wrap gap-2">
      {['XLSX', 'PDF', 'CSV'].map((type) => (
        <button key={type} className="button" disabled={busy} onClick={() => exportFile('export' + type)}>
          {type === 'XLSX' ? 'Excel' : type}
        </button>
      ))}
    </div>
  );
  return (
    <div className="td-dashboard">
      <SessionGuard {...{user, expire, logout, T, dirty}} />
      <aside className="td-desktop">
        <div className="td-rail">
          <button aria-label="TravelDev" onClick={() => jump('calculator')}>
            <Icon name="grid-fill" />
          </button>
          {navigation.map(([icon, label, click, active]) => (
            <button
              key={icon}
              title={label}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              onClick={click}
            >
              <Icon name={icon} />
            </button>
          ))}
          <button
            className="mt-auto"
            title={T('Penawaran', 'Quotation')}
            aria-label={T('Penawaran', 'Quotation')}
            onClick={() => jump('quote')}
          >
            <Icon name="send" />
          </button>
        </div>
        {sidebar}
      </aside>
      <dialog ref={drawer} className="td-drawer" aria-label="Menu">
        {sidebar}
      </dialog>
      <dialog ref={actions} className="td-dialog" aria-label={T('Aksi draft', 'Draft actions')}>
        {selected && (
          <>
            <div className="section-heading">
              <h2>{selected.data.title || T('Paket tanpa judul', 'Untitled package')}</h2>
              <CloseButton label={T('Tutup', 'Close')} onClick={() => actions.current.close()} />
            </div>
            <div className="flex justify-between gap-3">
              <button
                className="button danger"
                disabled={busy}
                onClick={() => {
                  actions.current.close();
                  removeDraft(selected);
                }}
              >
                <Icon name="trash" />
                {T('Hapus draft', 'Delete draft')}
              </button>
              <button
                className="button primary"
                disabled={busy}
                onClick={() => {
                  actions.current.close();
                  loadPackage(selected._id);
                }}
              >
                {T('Buka', 'Open')}
              </button>
            </div>
          </>
        )}
      </dialog>
      <main className="td-center" id="calculator">
        <header className="td-top">
          <button
            className="icon-button lg:hidden!"
            aria-label={T('Buka menu', 'Open menu')}
            onClick={() => drawer.current.showModal()}
          >
            <Icon name="list" />
          </button>
          <strong className="mr-auto text-lg tracking-tight lg:hidden">TravelDev</strong>
          {view === 'admin' ? <strong className="mr-auto">Admin</strong> : <label className="td-search">
            <Icon name="search" />
            <input
              type="search"
              aria-label={T('Cari draft', 'Search drafts')}
              placeholder={T('Cari paket atau nama klien...', 'Search package or client...')}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (view === 'editor' && e.target.value) {
                  setHistory(false);
                  showDrafts();
                }
              }}
            />
          </label>}
          <span className="td-caption hidden xl:block">Internal</span>
          <select aria-label="Bahasa / Language" id="language" value={lang} onChange={(e) => setLang(e.target.value)}>
            <option value="id">Indonesia</option>
            <option value="en">English</option>
          </select>
          <span className={'td-status max-lg:hidden! ' + (dirty ? 'amber' : 'green')}>{status}</span>
        </header>
        <div className="td-alerts">
          {error && (
            <div className="notice error" role="alert">
              {error}
              <CloseButton label={T('Tutup', 'Close')} onClick={() => setError('')} />
            </div>
          )}
          {message && (
            <div className="notice success" role="status">
              {message}
              <CloseButton label={T('Tutup', 'Close')} onClick={() => setMessage('')} />
            </div>
          )}
          {view === 'editor' && !validInput && (
            <div className="notice error" role="alert">
              {T(
                'Periksa angka atau tanggal. Jumlah tidak boleh negatif/pecahan, kurs harus lebih dari 0. Harga kosong tetap boleh disimpan.',
                'Check numbers or dates. Quantities must be nonnegative whole numbers and rates positive. Blank prices can still be saved.',
              )}
            </div>
          )}
        </div>
        <div key={view} className="grid min-w-0 grid-cols-1 gap-6">
          {view === 'admin' && user.admin ? (
            <AdminPanel {...{user, api, T, lang}} />
          ) : view === 'drafts' ? (
            <section className="card">
              <div className="section-heading">
                <h1>{history ? T('Riwayat perubahan terakhir', 'Recently updated') : T('Draft saya', 'My drafts')}</h1>
                <button className="button" disabled={loading} onClick={refreshList}>
                  <Icon name="arrow-clockwise" />
                  {T('Muat ulang', 'Refresh')}
                </button>
              </div>
              <button className="td-back" onClick={() => jump('calculator')}>
                ← {navigation[0][1]}
              </button>
              {draftTable(history ? selectedList.slice(0, 10) : selectedList)}
            </section>
          ) : (
            <>
              <section>
                <div className="section-heading">
                  <h1>{T('Akses cepat', 'Quick access')}</h1>
                  <span className={'td-status lg:hidden! ' + (dirty ? 'amber' : 'green')}>{status}</span>
                </div>
                <div className="td-quick">
                  <button className="td-tile td-blue" onClick={() => jump('details')}>
                    <span className="td-glass">
                      <Icon name="calculator" />
                    </span>
                    <strong>{navigation[0][1]}</strong>
                    <span className="block truncate">{draft.title || T('Paket baru', 'New package')}</span>
                    <span className="mt-auto flex w-full items-center gap-2 pt-2">
                      <Icon name="people" />
                      {draft.pax ?? '—'} pax <Icon name="arrow-up-right" className="ml-auto" />
                    </span>
                  </button>
                  <button className="td-tile" onClick={() => drafts()}>
                    <span className="td-icon">
                      <Icon name="folder2-open" />
                    </span>
                    <strong>{navigation[1][1]}</strong>
                    <span>
                      {loading ? '…' : list.length + (list.length === 200 ? '+' : '')}{' '}
                      {T('draft tersimpan', 'saved drafts')}
                    </span>
                    <span className="td-back mt-auto pt-2">{T('Buka draft', 'Open drafts')} →</span>
                  </button>
                  <div className="td-tile">
                    <span className="td-icon">
                      <Icon name="cloud-arrow-down" />
                    </span>
                    <strong>{T('Simpan & ekspor', 'Save & export')}</strong>
                    <button className="td-back" disabled={busy} onClick={() => save()}>
                      {busy ? T('Memproses…', 'Processing…') : T('Simpan draft', 'Save draft')}
                    </button>
                    <button className="td-back mt-auto pt-2" onClick={() => jump('exports')}>
                      {T('Ekspor internal', 'Internal export')} ↓
                    </button>
                  </div>
                </div>
              </section>
              <section id="details" className="card">
                <div className="section-heading">
                  <div>
                    <span className="section-label">01 / PACKAGE DETAILS</span>
                    <h2>{T('Pelanggan & perjalanan', 'Customer & trip')}</h2>
                  </div>
                  <i className="bi bi-person-vcard section-symbol" />
                </div>
                <div className="form-grid">
                  <Field
                    label={T('Nama paket', 'Package title')}
                    value={draft.title}
                    onChange={(v) => change('title', v)}
                    placeholder="Batam 3D2N Golf & Leisure"
                  />
                  <Field
                    label={T('Nama klien', 'Client name')}
                    value={draft.client}
                    onChange={(v) => change('client', v)}
                  />
                  <Field
                    label={T('Asal klien', 'Client origin')}
                    value={draft.origin}
                    onChange={(v) => change('origin', v)}
                  />
                  <Field
                    label={T('Disiapkan oleh', 'Prepared by')}
                    value={draft.preparedBy}
                    onChange={(v) => change('preparedBy', v)}
                  />
                  <Field
                    label={T('Tanggal kedatangan', 'Arrival date')}
                    type="date"
                    value={draft.arrival}
                    onChange={(v) => change('arrival', v)}
                  />
                  <Field
                    label={T('Durasi (hari)', 'Duration (days)')}
                    type="number"
                    min="0"
                    value={draft.days}
                    onChange={(v) => change('days', v)}
                  />
                  <Field
                    label={T('Jumlah pax paket', 'Package guest count')}
                    type="number"
                    min="0"
                    value={draft.pax}
                    onChange={(v) => change('pax', v)}
                  />
                  <Field label={T('Mata uang jual', 'Selling currency')}>
                    <select value={draft.currency} onChange={(e) => change('currency', e.target.value)}>
                      {['IDR', 'SGD', 'MYR'].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </Field>
                </div>
              </section>
              <section id="components">
                <div className="section-heading">
                  <div>
                    <span className="section-label">02 / Package Components</span>
                    <h2>{T('Rincian biaya / HPP', 'Cost breakdown / HPP')}</h2>
                  </div>
                  <span className="td-count">
                    {draft.items.length} {T('komponen', 'components')}
                  </span>
                </div>
                <div className="td-categories">
                  {categories.map(({ type, name, count, cost }) => (
                    <button
                      key={type}
                      className="td-category"
                      disabled={draft.items.length >= 100}
                      onClick={() => {
                        add(type);
                        requestAnimationFrame(() =>
                          document.getElementById('item-' + draft.items.length)?.scrollIntoView({ block: 'center' }),
                        );
                      }}
                    >
                      <span className="flex items-center justify-between">
                        <span className={'td-icon ' + type}>
                          <ServiceIcon type={type} />
                        </span>
                        <span className="td-count">{count}</span>
                        <Icon name="plus-lg" className="ml-auto" />
                      </span>
                      <strong>{name}</strong>
                      <span>{cost}</span>
                    </button>
                  ))}
                </div>
              </section>
              <MotionProvider>
                {draft.items.map((item, index) => (
                  <ItemCard
                    index={index}
                    key={item.id}
                    item={item}
                    row={result.rows[index]}
                    lang={lang}
                    currency={draft.currency}
                    componentMargins={usesComponentMargins(draft)}
                    pricingInvalid={result.pricingInvalid}
                    onChange={(value) =>
                      setDraft((d) => ({ ...d, items: d.items.map((i) => (i.id === item.id ? value : i)) }))
                    }
                    onRemove={() => setDraft((d) => ({ ...d, items: d.items.filter((i) => i.id !== item.id) }))}
                  />
                ))}
              </MotionProvider>
              <section className="card">
                <div className="section-heading">
                  <h2>{T('Draft terbaru', 'Recent drafts')}</h2>
                  <button className="td-back" onClick={() => drafts()}>
                    {T('Lihat semua', 'View all')} →
                  </button>
                </div>
                {draftTable(list.slice(0, 4))}
              </section>
              <section id="pricing" className="card">
                <span className="section-label">03 / SELLING PRICE</span>
                <h2>{T('Harga modal & harga jual', 'Cost & selling price')}</h2>
                <div className="form-grid">
                  <Field label={T('Metode harga jual', 'Selling price method')}>
                    <select
                      value={draft.pricingMethod ?? 'markup'}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, pricingMethod: e.target.value, margin: d.margin ?? 15 }))
                      }
                    >
                      <option value="markup">{T('Markup dari modal', 'Markup on cost')}</option>
                      <option value="grossUp">
                        {T('Gross up / margin dari harga jual', 'Gross up / margin on selling price')}
                      </option>
                    </select>
                  </Field>
                  {draft.pricingMethod === 'grossUp' ? (
                    <Field
                      label={T('Margin global (%)', 'Global margin (%)')}
                      type="number"
                      min="0"
                      max="99.99"
                      step="any"
                      value={draft.margin}
                      onChange={(v) => change('margin', v)}
                    />
                  ) : (
                    <Field
                      label={T('Markup dari modal (%)', 'Markup on cost (%)')}
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      value={draft.markup}
                      onChange={(v) => change('markup', v)}
                    />
                  )}
                  <Field
                    label="1 SGD = IDR"
                    type="number"
                    min="0.01"
                    step="any"
                    value={draft.sgdRate}
                    onChange={(v) => change('sgdRate', v ?? 0)}
                  />
                  <Field
                    label="1 MYR = IDR"
                    type="number"
                    min="0.01"
                    step="any"
                    value={draft.myrRate}
                    onChange={(v) => change('myrRate', v ?? 0)}
                  />
                </div>
                {draft.pricingMethod === 'grossUp' && (
                  <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                    <div className="segmented flex-wrap" role="group" aria-label={T('Penerapan margin', 'Margin scope')}>
                      {['global', 'component'].map(scope => {
                        const active = (draft.marginMode ?? 'global') === scope;
                        return (
                          <button type="button" key={scope} aria-pressed={active}
                            className={active ? 'active' : ''}
                            onClick={() => change('marginMode', scope)}>
                            {scope === 'global' ? 'Global' : T('Per komponen', 'By component')}
                          </button>
                        );
                      })}
                    </div>
                    {usesComponentMargins(draft) ? (
                      <>
                        <p className="hint">
                          {T('Kosongkan untuk mengikuti margin global. Untuk tarif khusus, isi margin di kartu layanan.',
                            'Leave blank to use the global margin. Set individual margins on service cards.')}
                        </p>
                        <div className="form-grid mt-4">
                          {categories.map(({ type, name }) => (
                            <Field key={type} label={name + ' (%)'} type="number" min="0" max="99.99" step="any"
                              value={draft.categoryMargins?.[type]} placeholder={String(draft.margin ?? '')}
                              onChange={v => change('categoryMargins', { ...draft.categoryMargins, [type]: v })} />
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="hint">{T('Semua layanan mengikuti margin global.', 'All services use the global margin.')}</p>
                    )}
                  </div>
                )}
                <button type="button" className="td-back mt-4" onClick={saveDefaults}
                  disabled={busy || !pricingSchema.safeParse(draft).success}>
                  <Icon name="bookmark" /> {T('Simpan sebagai pengaturan harga paket baru', 'Save pricing defaults for new packages')}
                </button>
                <p className="hint">
                  {draft.pricingMethod === 'grossUp'
                    ? T(
                        'Harga jual = modal ÷ (1 − margin / 100). Margin maksimal 99,99%.',
                        'Selling price = cost ÷ (1 − margin / 100). Maximum margin: 99.99%.',
                      )
                    : T('Harga jual = modal × (1 + markup / 100).', 'Selling price = cost × (1 + markup / 100).')}{' '}
                  {T(
                    'Margin khusus item hanya berlaku untuk paket ini.',
                    'Individual overrides apply only to this package.',
                  )}
                </p>
                {result.pricingInvalid && (
                  <p role="alert" className="error-text">
                    {T(
                      'Periksa persentase dan kurs. Harga jual belum dapat dihitung.',
                      'Check the percentage and exchange rates. Selling prices cannot be calculated yet.',
                    )}
                  </p>
                )}
                <p className="hint">
                  {T(
                    'Kurs diisi manual. Nilai awal hanya contoh, bukan kurs terkini. Harga per pax otomatis dari total jual ÷ jumlah pax.',
                    'Enter rates manually. Initial values are examples, not live rates. Per-pax price is calculated from total selling price ÷ guests.',
                  )}
                </p>
              </section>
              <section className="card">
                <span className="section-label">04 / CLIENT PROPOSAL</span>
                <h2>{T('Itinerary & catatan', 'Itinerary & notes')}</h2>
                <div className="form-grid">
                  <Field label={T('Rencana perjalanan (opsional)', 'Itinerary (optional)')}>
                    <textarea
                      value={draft.itinerary}
                      onChange={(e) => change('itinerary', e.target.value)}
                      maxLength={4000}
                      placeholder={T('Hari 1: Kedatangan dan city tour…', 'Day 1: Arrival and city tour…')}
                    />
                  </Field>
                  <Field label={T('Catatan / pengecualian', 'Notes / exclusions')}>
                    <textarea value={draft.notes} onChange={(e) => change('notes', e.target.value)} maxLength={4000} />
                  </Field>
                </div>
              </section>
              <section id="quote" className="card">
                <p className="hint">
                  {T(
                    'Periksa penawaran, lalu salin teks untuk dikirim ke klien.',
                    'Review and copy the text to send to your client.',
                  )}
                </p>
                <button className="button mb-4" disabled={busy} onClick={() => save()}>
                  {T('Simpan draft', 'Save draft')}
                </button>
                <div className="section-heading">
                  <h2>{T('Pratinjau penawaran', 'Ready-to-copy client preview')}</h2>
                  <button className="button primary" onClick={copy} disabled={!draft.items.length || !validInput}>
                    <i className="bi bi-clipboard" />
                    {T('Salin teks', 'Copy text')}
                  </button>
                </div>
                <div className="segmented" aria-label={T('Mode penawaran', 'Quote mode')}>
                  <button
                    aria-pressed={mode === 'summary'}
                    className={mode === 'summary' ? 'active' : ''}
                    onClick={() => setMode('summary')}
                  >
                    {T('Ringkas', 'Summary')}
                  </button>
                  <button
                    aria-pressed={mode === 'detail'}
                    className={mode === 'detail' ? 'active' : ''}
                    onClick={() => setMode('detail')}
                  >
                    {T('Detail', 'Detailed')}
                  </button>
                </div>
                <p className="hint">
                  {T(
                    'Preview klien menampilkan harga jual sesuai metode yang dipilih.',
                    'Client preview shows selling prices using the selected method.',
                  )}
                </p>
                <textarea
                  className="quote"
                  ref={quoteRef}
                  readOnly
                  value={quoteText(draft, mode, lang)}
                  aria-label={T('Teks penawaran', 'Quotation text')}
                />
              </section>
              <section className="card internal-table">
                <div className="section-heading">
                  <h2>{T('Rekap HPP internal', 'Internal HPP — full breakdown')}</h2>
                  <span className="badge green">INTERNAL</span>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>{T('Komponen', 'Component')}</th>
                        <th>{T('Rincian perhitungan (IDR)', 'Calculation details (IDR)')}</th>
                        <th>HPP (IDR)</th>
                        <th>
                          {T('Harga jual', 'Selling')} ({draft.currency})
                        </th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.rows.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <strong>{labels[lang][row.type]}</strong>
                            <small>{description(row, lang)}</small>
                          </td>
                          <td>{formula(row, formatMoney(row.unit, 'IDR', lang))}</td>
                          <td>{formatMoney(row.cost, 'IDR', lang)}</td>
                          <td>{formatMoney(row.selling, draft.currency, lang)}</td>
                          <td>
                            {row.priceMissing
                              ? T('Belum ada harga', 'No price yet')
                              : row.quantityMissing
                                ? T('Jumlah belum lengkap', 'Quantity incomplete')
                                : T('Terisi', 'Priced')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section id="exports" className="card">
                <h2>{T('Ekspor internal', 'Internal export')}</h2>
                <p className="hint">
                  {T(
                    'File memuat rincian modal dan profit. Untuk klien, salin teks penawaran.',
                    'Files include costs and profit. Copy the quotation text for clients.',
                  )}
                </p>
                {exportButtons}
              </section>
            </>
          )}
        </div>
      </main>
      <Summary {...{ T, user, draft, result, price, categories, lang, busy, status, save, jump }} />
      <button className="td-mobile" onClick={() => document.getElementById('summary').scrollIntoView()}>
        <span>
          {T('Harga final / pax', 'Final price / pax')}
          <strong className="block text-base">{price}</strong>
        </span>
        <span>
          {T('Rincian', 'Breakdown')} <Icon name="arrow-down" />
        </span>
      </button>
    </div>
  );
}

function CloseButton({ label, onClick }) {
  return (
    <button type="button" className="td-close" aria-label={label} onClick={onClick}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}

function Icon({ name, className = '' }) {
  return <i aria-hidden="true" className={'bi bi-' + name + ' ' + className} />;
}

function Summary({ T, user, draft, result, price, categories, lang, busy, status, save, jump }) {
  const gross = draft.pricingMethod === 'grossUp';
  const margin = result.actualMargin ?? 0;
  const metrics = [
    ['wallet2', T('Total jual', 'Total selling'), formatMoney(result.total, draft.currency, lang)],
    ['layers', T('Total modal / HPP', 'Total cost / HPP'), formatMoney(result.cost, 'IDR', lang)],
    ['graph-up-arrow', 'Profit (IDR)', formatMoney(result.profit, 'IDR', lang)],
    [
      'percent',
      gross ? T('Margin aktual', 'Actual margin') : 'Markup',
      gross ? (result.actualMargin == null ? '—' : margin.toFixed(2) + '%') : (draft.markup ?? '—') + '%',
    ],
  ];
  return (
    <aside id="summary" className="td-summary">
      <div className="flex items-center gap-3">
        <span className="td-avatar">{(user.name || user.email).slice(0, 2).toUpperCase()}</span>
        <b className="truncate text-base">
          {T('Halo', 'Hi')}, {user.name || 'Travel team'}
        </b>
        <span className="ml-auto text-lg text-blue-600" role="img" aria-label={status} title={status}>
          <Icon name={busy ? 'hourglass-split' : 'cloud'} />
        </span>
      </div>
      <div>
        <span className="section-label">Live Calculation</span>
        <h2>{T('Hasil perhitungan', 'Calculation results')}</h2>
      </div>
      <div className="td-blue rounded-2xl p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/25 bg-white/20 px-3 py-1 text-xs backdrop-blur-md">
            {T('Harga final / pax', 'Final price / pax')}
          </span>
          <div
            className="td-ring"
            style={{ '--margin': Math.max(0, margin) + '%' }}
            aria-label={'Profit ' + margin.toFixed(1) + '%'}
          >
            <span>{result.total > 0 ? margin.toFixed(1) + '%' : '—'}</span>
          </div>
        </div>
        <strong className="mt-2 block text-2xl tracking-tight">{price}</strong>
        <div className="mt-1 text-xs text-blue-50">
          {formatMoney(result.total, draft.currency, lang)} ÷ {draft.pax ?? '—'} pax
        </div>
        <div className="mt-4 flex gap-4 text-xs">
          <span>● HPP</span>
          <span>
            <span className="text-cyan-200">●</span> Profit
          </span>
        </div>
      </div>
      {result.incomplete && (
        <div className="amber flex items-center gap-2 rounded-xl p-3 text-xs">
          <Icon name="exclamation-circle" />
          {T('Draft belum lengkap. Total masih sementara.', 'Draft is incomplete. Totals are provisional.')}
        </div>
      )}
      <div>
        {metrics.map(([icon, label, value]) => (
          <div className="td-row" key={icon}>
            <span className="td-icon">
              <Icon name={icon} />
            </span>
            {label}
            <b>{value}</b>
          </div>
        ))}
      </div>
      <div>
        <h3>{T('Modal per komponen', 'Cost by component')}</h3>
        {categories.map(({ type, name, cost, missing }) => (
          <div key={type} className="td-row">
            <span className={'td-icon ' + type}>
              <ServiceIcon type={type} />
            </span>
            <span>
              {name}
              {missing && <small className="block text-amber-700">{T('Belum lengkap', 'Incomplete')}</small>}
            </span>
            <b>{cost}</b>
          </div>
        ))}
      </div>
      <details>
        <summary>{T('Konversi mata uang', 'Currency conversion')}</summary>
        <div className="conversion">
          {['IDR', 'SGD', 'MYR'].map((c) => (
            <div key={c}>
              <span>{c}</span>
              <b>
                {formatMoney(
                  (result.total * result.rate) / (c === 'IDR' ? 1 : c === 'SGD' ? draft.sgdRate : draft.myrRate),
                  c,
                  lang,
                )}
              </b>
            </div>
          ))}
        </div>
      </details>
      <div className="td-cta">
        <small className="text-center text-slate-600">
          {T('Pengiriman manual lewat salin teks.', 'Send manually using copied text.')}
        </small>
        <button className="button" disabled={busy} onClick={() => save()}>
          <Icon name="cloud-check" />
          {T('Simpan draft', 'Save draft')}
        </button>
        <button
          className="button primary"
          disabled={busy}
          onClick={async () => {
            await save();
            jump('quote');
          }}
        >
          <Icon name="send" />
          {T('Simpan & kirim penawaran', 'Save & send quote')}
        </button>
      </div>
    </aside>
  );
}

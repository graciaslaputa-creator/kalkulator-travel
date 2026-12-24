'use client';
import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import { labels,formatMoney,tr } from '../lib/calculator.js';
import ServiceIcon from './ServiceIcon.js';
export function Field({label,value,onChange,type='text',children,...rest}){return <label className="field"><span>{label}</span>{children||<input type={type} value={value??''} onChange={e=>onChange(type==='number'?(e.target.value===''?null:Number(e.target.value)):e.target.value)} {...rest}/>}</label>;}
export default function ItemCard({index,item,row,onChange,onRemove,lang,currency,componentMargins,pricingInvalid}){
 const T=(id,en)=>tr(lang,id,en),set=(key,value)=>onChange({...item,[key]:value}),number=(key,label,extra={})=><Field key={key} label={label} type="number" min="0" step="1" value={item[key]} onChange={v=>set(key,v)} {...extra}/>;
 const select=(key,label,options)=><Field label={label}><select value={item[key]} onChange={e=>set(key,e.target.value)}>{options.map(([v,name])=><option key={v} value={v}>{name}</option>)}</select></Field>;
 const [expanded, setExpanded] = useState(true);
 const panelId = useId();
 const status = row.priceMissing ? T('Belum ada harga','No price yet')
   : row.quantityMissing ? T('Jumlah belum lengkap','Quantity incomplete') : T('Terisi','Priced');
 return <motion.article id={"item-"+index} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} className="card item-card">
  <div className="flex items-center gap-3">
   <h3 className="min-w-0 flex-1">
    <button type="button" className="service-toggle" aria-expanded={expanded} aria-controls={panelId}
      onClick={() => setExpanded(open => !open)}>
     <span className={'td-icon '+item.type}><ServiceIcon type={item.type}/></span>
     <span className="min-w-0 flex-1">
      {labels[lang][item.type]}
      {!expanded && item.name && <small className="block truncate font-normal text-slate-600">{item.name}</small>}
     </span>
     <span className={'badge '+(row.incomplete?'amber':'green')}>{status}</span>
     <i className="bi bi-chevron-down" aria-hidden="true"/>
    </button>
   </h3>
   <button type="button" className="icon-button danger" title={T('Hapus komponen','Remove component')}
     aria-label={T('Hapus komponen','Remove component')} onClick={onRemove}>
    <i className="bi bi-trash" aria-hidden="true"/>
   </button>
  </div>
  {!expanded && <div className="item-total">
    <span>{T('Subtotal harga jual','Selling subtotal')}</span>
    <strong>{formatMoney(pricingInvalid ? null : row.selling,currency,lang)}</strong>
  </div>}
  <div id={panelId} hidden={!expanded}>
 <p className="hint">{T('Isi harga modal vendor dalam IDR. Harga jual dihitung dari metode harga jual paket.','Enter vendor costs in IDR. Selling prices use the package pricing method.')}</p>
 <div className="form-grid"><Field label={T(item.type==='golf'?'Nama lapangan / course':'Nama vendor / layanan',item.type==='golf'?'Course name':'Vendor / service name')} value={item.name} onChange={v=>set('name',v)} placeholder={T('Boleh diisi nanti','Can be filled later')}/>
 {['hotel','golf'].includes(item.type)&&<>{select('dayType',T('Pilihan tarif','Rate type'),[['weekday','Weekday'],['weekend','Weekend']])}{number('weekdayPrice',T('Tarif weekday (IDR)','Weekday rate (IDR)'),{step:'any'})}{number('weekendPrice',T('Tarif weekend (IDR)','Weekend rate (IDR)'),{step:'any'})}</>}
 {item.type==='hotel'&&<>{number('rooms',T('Jumlah kamar','Rooms'))}{number('nights',T('Jumlah malam','Nights'))}<Field label={T('Tipe kamar','Room type')} value={item.roomType} onChange={v=>set('roomType',v)}/></>}
 {item.type==='ferry'&&<>{select('trip',T('Jenis tiket','Ticket type'),[['round',T('2-way / pulang-pergi','2-way / round trip')],['one',T('1-way / sekali jalan','1-way / one way')]])}{number('price',T('Harga tiket / pax (IDR)','Ticket price / pax (IDR)'),{step:'any'})}{number('pax',T('Jumlah pax ferry','Ferry guests'))}{select('originCountry',T('Negara keberangkatan','Departure country'),[['','—'],['Indonesia','Indonesia'],['Malaysia','Malaysia'],['Singapore','Singapore']])}<Field label={T('Pelabuhan keberangkatan','Departure port')} value={item.originPort} onChange={v=>set('originPort',v)}/>{select('destinationCountry',T('Negara tujuan','Destination country'),[['','—'],['Indonesia','Indonesia'],['Malaysia','Malaysia'],['Singapore','Singapore']])}<Field label={T('Pelabuhan tujuan','Destination port')} value={item.destinationPort} onChange={v=>set('destinationPort',v)}/></>}
 {item.type==='golf'&&<>{number('holes',T('Jumlah holes','Holes'))}{number('pax',T('Jumlah pax golf','Golf guests'))}{['caddie','buggy','insurance'].map(extra=><div className="golf-extra" key={extra}><label className="check-label"><input type="checkbox" checked={item[extra]} onChange={e=>set(extra,e.target.checked)}/>{extra[0].toUpperCase()+extra.slice(1)}</label>{item[extra]&&number(extra+'Price',T('Tambahan / pax (IDR)','Extra / pax (IDR)'),{step:'any'})}</div>)}</>}
 {item.type==='transport'&&<>{select('service',T('Jenis layanan','Service type'),[['transfer','Pick Up & Drop Off Only'],['full','Full Include']])}<Field label={T('Rute','Route')} value={item.route} onChange={v=>set('route',v)}/>{number('capacity',T('Kapasitas / jumlah pax','Capacity / guests'))}{item.service==='transfer'?<>{select('basis',T('Dasar harga','Pricing basis'),[['vehicle',T('Per mobil / hari','Per vehicle / day')],['pax',T('Per pax / hari','Per pax / day')]])}{number('price',item.basis==='pax'?T('Tarif / pax / hari (IDR)','Rate / pax / day (IDR)'):T('Tarif / mobil / hari (IDR)','Rate / vehicle / day (IDR)'),{step:'any'})}{item.basis==='pax'?number('pax',T('Jumlah pax','Guests')):number('vehicles',T('Jumlah mobil','Vehicles'))}</>:<>{number('price',T('Paket full / hari (IDR)','Full package / day (IDR)'),{step:'any'})}</>}{number('days',T('Jumlah hari','Days'),{min:'1'})}</>}
 {componentMargins && number('marginOverride',T('Margin khusus item (%)','Item margin (%)'),{
   max:'99.99',step:'any',placeholder:T('Ikuti ','Use ')+(row.inheritedMargin ?? '—')+'%',
 })}
 <Field label={T('Keterangan (opsional)','Notes (optional)')} value={item.notes} onChange={v=>set('notes',v)}/></div>
 {item.type==='hotel'&&<p className="hint">{T('Tarif kamar per malam. Biaya = tarif terpilih × kamar × malam.','Room rate per night. Cost = selected rate × rooms × nights.')}</p>}
 {item.type==='ferry'&&<p className="hint">{T('Untuk 2-way, isi total tiket pergi + pulang per pax; tidak dikalikan 2 lagi.','For 2-way, enter the complete return ticket price per guest; no extra ×2.')}</p>}
 {item.type==='golf'&&<p className="hint">{T('Tarif sesuai jumlah holes. Caddie, buggy, dan insurance diisi per pax, lalu dikalikan jumlah pax.','Rate is for the selected holes. Caddie, buggy and insurance are entered per guest and multiplied by guests.')}</p>}
 {item.type==='transport'&&<p className="hint">{item.service==='full'?T('Harga paket seluruh layanan per hari sudah mencakup mobil, driver, BBM, parkir, dan air mineral. Biaya = paket per hari × hari.','Daily package covers all vehicles, driver, fuel, parking and mineral water. Cost = daily package × days.'):T('Masukkan tarif total rute per hari. Biaya = tarif × jumlah mobil atau pax × hari. Untuk transfer satu kali, isi 1 hari.','Enter the entire route rate per day. Cost = rate × vehicles or guests × days. For a one-time transfer, enter 1 day.')}</p>}
 <div className="item-total"><span>{T('Subtotal modal / HPP','Cost subtotal / HPP')}</span><strong>{formatMoney(row.cost,'IDR',lang)}</strong>{row.incomplete&&<small>{T('Estimasi sementara','Provisional estimate')}</small>}</div><div className="item-total"><span>{T('Subtotal harga jual','Selling subtotal')}</span><strong>{formatMoney(pricingInvalid?null:row.selling,currency,lang)}</strong></div>
 <div className="item-total">
   <span>{T('Laba','Profit')}{componentMargins && !pricingInvalid && ' · Gross up '+row.appliedPercent+'%'}</span>
   <strong>{formatMoney(row.profit,'IDR',lang)}</strong>
 </div>
  </div>
 </motion.article>;
}

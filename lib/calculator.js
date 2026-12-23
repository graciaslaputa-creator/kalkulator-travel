import { migrateDraft } from './migrations.js';
export const labels={id:{hotel:'Hotel',ferry:'Ferry',transport:'Transportasi',golf:'Golf'},en:{hotel:'Hotel',ferry:'Ferry',transport:'Transport',golf:'Golf'}};
export const tr=(lang,id,en)=>lang==='en'?en:id;
const n=v=>typeof v==='number'&&Number.isFinite(v)?v:0;
export const usesComponentMargins = draft =>
 draft.pricingMethod === 'grossUp' && draft.marginMode === 'component';

export function calculate(draft){
 draft=migrateDraft(draft);
 const rawRate=draft.currency==='SGD'?draft.sgdRate:draft.currency==='MYR'?draft.myrRate:1;
 const pricingMethod=draft.pricingMethod??'markup';
 const gross = pricingMethod === 'grossUp';
 const component = usesComponentMargins(draft);
 const percentage = gross ? draft.margin : draft.markup;
 const invalidPercent = value => !Number.isFinite(value) || value < 0 || value > (gross ? 99.99 : 100);
 const pricingInvalid = !(rawRate > 0) || !Number.isFinite(rawRate)
   || !['markup','grossUp'].includes(pricingMethod) || invalidPercent(percentage)
   || (component && [...Object.values(draft.categoryMargins ?? {}), ...draft.items.map(i => i.marginOverride)]
     .some(value => value != null && invalidPercent(value)));
 const rate=pricingInvalid?1:rawRate;
 const scale=draft.currency==='IDR'?1:100;
 const rows=draft.items.map(item=>{
  let unit=0,quantity=0,priceMissing=false,quantityMissing=false,factors=[];
  const price=v=>{if(!(n(v)>0))priceMissing=true;return n(v);};
  const count=v=>{if(!(n(v)>0))quantityMissing=true;return n(v);};
  if(item.type==='hotel'){unit=price(item.dayType==='weekend'?item.weekendPrice:item.weekdayPrice);factors=[count(item.rooms),count(item.nights)];quantity=factors[0]*factors[1];}
  if(item.type==='ferry'){unit=price(item.price);quantity=count(item.pax);factors=[quantity];}
  if(item.type==='golf'){unit=price(item.dayType==='weekend'?item.weekendPrice:item.weekdayPrice);for(const extra of ['caddie','buggy','insurance'])if(item[extra])unit+=price(item[extra+'Price']);quantity=count(item.pax);factors=[quantity];}
  if(item.type==='transport'){unit=price(item.price);factors=item.service==='full'?[count(item.days)]:[count(item.basis==='pax'?item.pax:item.vehicles),count(item.days)];quantity=factors.reduce((total,value)=>total*value,1);}
  const cost=unit*quantity;
  const inheritedMargin = component ? draft.categoryMargins?.[item.type] ?? draft.margin : draft.margin;
  const appliedPercent = component ? item.marginOverride ?? inheritedMargin : percentage;
  const multiplier = pricingInvalid ? 0 : gross ? 1 / (1 - appliedPercent / 100) : 1 + appliedPercent / 100;
  const sellingMinor=pricingInvalid?0:Math.round(cost*multiplier/rate*scale);
  const profit = pricingInvalid ? null : sellingMinor / scale * rate - cost;
  return {...item,appliedPercent,inheritedMargin,profit,unit,quantity,factors,cost,selling:sellingMinor/scale,sellingMinor,priceMissing,quantityMissing,incomplete:priceMissing||quantityMissing};
 });
 const cost=rows.reduce((a,r)=>a+r.cost,0),total=rows.reduce((a,r)=>a+r.sellingMinor,0)/scale;
 const incomplete=pricingInvalid||rows.length===0||rows.some(r=>r.incomplete)||!(n(draft.pax)>0);
 const profit = pricingInvalid ? null : total * rate - cost;
 const actualMargin = total > 0 && profit != null ? profit / (total * rate) * 100 : null;
 return {rows,cost,total,pricingInvalid,profit,actualMargin,perPax:!pricingInvalid&&n(draft.pax)>0?total/draft.pax:null,incomplete,missingPrices:rows.filter(r=>r.priceMissing).length,rate};
}
export function formatMoney(value,currency='IDR',lang='id'){if(value==null||!Number.isFinite(value))return '—';return new Intl.NumberFormat(lang==='en'?'en-SG':'id-ID',{style:'currency',currency,minimumFractionDigits:currency==='IDR'?0:2,maximumFractionDigits:currency==='IDR'?0:2}).format(value);}
export function description(row,lang='id'){
 const name=row.name||tr(lang,'Nama belum diisi','Name not entered');
 if(row.type==='hotel')return `${name} · ${row.dayType} · ${row.nights??'—'} ${tr(lang,'malam','nights')} · ${row.rooms??'—'} ${tr(lang,'kamar','rooms')}${row.roomType?' · '+row.roomType:''}`;
 if(row.type==='ferry')return `${name} · ${row.trip==='one'?'1-way':'2-way'} · ${[row.originPort,row.originCountry].filter(Boolean).join(', ')} → ${[row.destinationPort,row.destinationCountry].filter(Boolean).join(', ')} · ${row.pax??'—'} pax`;
 if(row.type==='golf')return `${name} · ${row.dayType} · ${row.holes??'—'} holes · ${row.pax??'—'} pax${['caddie','buggy','insurance'].filter(k=>row[k]).map(k=>' + '+k).join('')}`;
 return `${name} · ${row.service==='full'?tr(lang,'Full Include (mobil, driver, BBM, parkir, mineral)','Full Include (vehicle, driver, fuel, parking, water)'):tr(lang,'Pick Up & Drop Off','Pick Up & Drop Off')} · ${row.days??'—'} ${tr(lang,'hari','days')}${row.route?' · '+row.route:''}${row.capacity?' · '+row.capacity+' pax '+tr(lang,'kapasitas','capacity'):''}`;
}
export function formula(row,unit){return [unit,...row.factors.map(String)].join(' × ');}
export function quoteText(draft,mode='summary',lang='id'){
 const result=calculate(draft),lines=[(draft.title||tr(lang,'Penawaran paket','Package quotation')).toUpperCase(),`${tr(lang,'Klien','Client')}: ${draft.client||'—'}`,`${draft.pax??'—'} pax${draft.arrival?' · '+draft.arrival:''}${draft.days?' · '+draft.days+' '+tr(lang,'hari','days'):''}`];
 if(result.incomplete)lines.push(tr(lang,'DRAFT — ESTIMASI BELUM LENGKAP. Komponen belum berharga tidak dihitung penuh.','DRAFT — INCOMPLETE ESTIMATE. Unpriced components are not fully included.'));
 for(const type of ['hotel','ferry','transport','golf']){
  const rows=result.rows.filter(r=>r.type===type);if(!rows.length)continue;
  lines.push('',labels[lang][type]+':');
  if(mode==='summary'){
   lines.push(rows.map(r=>description(r,lang)).join('; '));
   lines.push(`${tr(lang,'Total','Total')}: ${formatMoney(rows.reduce((a,r)=>a+r.selling,0),draft.currency,lang)}${rows.some(r=>r.incomplete)?' ('+tr(lang,'sementara','provisional')+')':''}`);
  }else for(const row of rows){
   lines.push('• '+description(row,lang));
   if(row.priceMissing)lines.push('  '+tr(lang,'Belum ada harga lengkap','Price not complete yet'));
   const unit=row.quantity?row.selling/row.quantity:0;
   lines.push('  '+formula(row,formatMoney(unit,draft.currency,lang))+' = '+formatMoney(row.selling,draft.currency,lang));
  }
 }
 lines.push('',`${tr(lang,'TOTAL KESELURUHAN','GRAND TOTAL')}: ${formatMoney(result.total,draft.currency,lang)}`,`${tr(lang,'HARGA FINAL / PAX','FINAL PRICE / PAX')}: ${formatMoney(result.perPax,draft.currency,lang)}`,tr(lang,'Harga satuan dibulatkan untuk tampilan; total komponen menjadi acuan.','Unit prices are rounded for display; component totals are authoritative.'));
 if(draft.itinerary)lines.push('',tr(lang,'RENCANA PERJALANAN','ITINERARY'),draft.itinerary);
 if(draft.notes)lines.push('',tr(lang,'Catatan','Notes')+': '+draft.notes);
 return lines.join('\n');
}

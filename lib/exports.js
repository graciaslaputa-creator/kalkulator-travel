import { calculate,description,labels,quoteText,tr,usesComponentMargins } from './calculator.js';
const pricingLabel=d=>usesComponentMargins(d)?`Gross up / global: ${d.margin}%`:d.pricingMethod==='grossUp'?`Gross up / margin: ${d.margin}%`:`Markup: ${d.markup}%`;
const fileName=d=>`${(d.title||'paket-travel').replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,60)}-${new Date().toISOString().slice(0,10)}`;
function download(data,type,name){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function exportRows(draft,lang){const r=calculate(draft);return r.rows.map(row=>[labels[lang][row.type],description(row,lang),row.priceMissing?tr(lang,'Belum ada harga','No price yet'):row.quantityMissing?tr(lang,'Jumlah belum lengkap','Quantity incomplete'):tr(lang,'Terisi','Priced'),row.unit,row.factors.join(' × '),row.cost,row.selling,row.appliedPercent,row.profit]);}
export function csvCell(value){const text=String(value??'');const safe=/^[\s]*[=+@-]/.test(text)?"'"+text:text;return '"'+safe.replaceAll('"','""')+'"';}
export function exportCSV(draft,lang='id'){
 const r=calculate(draft);const rows=[['Travel Dev',draft.title],['Client',draft.client],['Status',r.incomplete?'DRAFT / INCOMPLETE':'PRICED'],[],['Component','Description','Status','Unit cost IDR','Multiplier','Total HPP IDR',`Selling ${draft.currency}`,draft.pricingMethod==='grossUp'?'Gross up (%)':'Markup (%)','Profit IDR'],...exportRows(draft,lang),[],['Total HPP IDR',r.cost],['Total selling '+draft.currency,r.total],['Final / pax '+draft.currency,r.perPax??''],['Profit IDR',r.profit],['Pricing method',pricingLabel(draft)],['Actual margin (%)',r.actualMargin??'']];
 download('\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8',fileName(draft)+'.csv');
}
export function workbookSheets(draft,lang='id'){
 const r=calculate(draft);
 const header=['Component','Description','Status','Unit cost IDR','Multiplier','HPP total IDR',`Selling ${draft.currency}`,draft.pricingMethod==='grossUp'?'Gross up (%)':'Markup (%)','Profit IDR'].map(value=>({value,fontWeight:'bold',backgroundColor:'#23694E',textColor:'#FFFFFF',wrap:true}));
 const data=[['Travel Dev — Internal HPP'],[draft.title||'Draft'],['Client',draft.client],['Pax',draft.pax??''],['Status',r.incomplete?'DRAFT / INCOMPLETE':'PRICED'],[],header,...exportRows(draft,lang).map(row=>row.map(value=>({value,type:typeof value==='number'?Number:String,wrap:true}))),[],['Total HPP IDR',r.cost],['Total selling '+draft.currency,r.total],['Final / pax '+draft.currency,r.perPax??''],['Profit IDR',r.profit],['Pricing method',pricingLabel(draft)],['Actual margin (%)',r.actualMargin??'']];
 return [{sheet:'HPP & Paket',data,columns:[25,70,25,22,18,23,23,18,23].map(width=>({width})),stickyRowsCount:7},{sheet:'Client quote',data:quoteText(draft,'detail',lang).split('\n').map(value=>[{value,wrap:true}]),columns:[{width:110}]}];
}
export async function exportXLSX(draft,lang='id'){
 const writeExcelFile=(await import('write-excel-file/universal-single-thread')).default;
 download(await writeExcelFile(workbookSheets(draft,lang)).toArrayBuffer(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',fileName(draft)+'.xlsx');
}

export async function exportPDF(draft,lang='id'){(await createPDF(draft,lang)).save(fileName(draft)+'.pdf');}

export async function createPDF(draft, lang = 'id') {
 const { renderPDF } = await import('./pdf.js');
 return renderPDF(draft, lang, pricingLabel(draft));
}

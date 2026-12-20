import { calculate,description,formatMoney,formula,labels,quoteText,tr } from './calculator.js';
const pricingLabel=d=>d.pricingMethod==='grossUp'?`Gross up / margin: ${d.margin}%`:`Markup: ${d.markup}%`;
const fileName=d=>`${(d.title||'paket-travel').replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,60)}-${new Date().toISOString().slice(0,10)}`;
function download(data,type,name){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function exportRows(draft,lang){const r=calculate(draft);return r.rows.map(row=>[labels[lang][row.type],description(row,lang),row.priceMissing?tr(lang,'Belum ada harga','No price yet'):row.quantityMissing?tr(lang,'Jumlah belum lengkap','Quantity incomplete'):tr(lang,'Terisi','Priced'),row.unit,row.factors.join(' × '),row.cost,row.selling]);}
export function csvCell(value){const text=String(value??'');const safe=/^[\s]*[=+@-]/.test(text)?"'"+text:text;return '"'+safe.replaceAll('"','""')+'"';}
export function exportCSV(draft,lang='id'){
 const r=calculate(draft);const rows=[['Travel Dev',draft.title],['Client',draft.client],['Status',r.incomplete?'DRAFT / INCOMPLETE':'PRICED'],[],['Component','Description','Status','Unit cost IDR','Multiplier','Total HPP IDR',`Selling ${draft.currency}`],...exportRows(draft,lang),[],['Total HPP IDR',r.cost],['Total selling '+draft.currency,r.total],['Final / pax '+draft.currency,r.perPax??''],['Profit IDR',r.profit],['Pricing method',pricingLabel(draft)]];
 download('\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8',fileName(draft)+'.csv');
}
export function workbookSheets(draft,lang='id'){
 const r=calculate(draft);
 const header=['Component','Description','Status','Unit cost IDR','Multiplier','HPP total IDR',`Selling ${draft.currency}`].map(value=>({value,fontWeight:'bold',backgroundColor:'#23694E',textColor:'#FFFFFF',wrap:true}));
 const data=[['Travel Dev — Internal HPP'],[draft.title||'Draft'],['Client',draft.client],['Pax',draft.pax??''],['Status',r.incomplete?'DRAFT / INCOMPLETE':'PRICED'],[],header,...exportRows(draft,lang).map(row=>row.map(value=>({value,type:typeof value==='number'?Number:String,wrap:true}))),[],['Total HPP IDR',r.cost],['Total selling '+draft.currency,r.total],['Final / pax '+draft.currency,r.perPax??''],['Profit IDR',r.profit],['Pricing method',pricingLabel(draft)]];
 return [{sheet:'HPP & Paket',data,columns:[25,70,25,22,18,23,23].map(width=>({width})),stickyRowsCount:7},{sheet:'Client quote',data:quoteText(draft,'detail',lang).split('\n').map(value=>[{value,wrap:true}]),columns:[{width:110}]}];
}
export async function exportXLSX(draft,lang='id'){
 const writeExcelFile=(await import('write-excel-file/universal-single-thread')).default;
 download(await writeExcelFile(workbookSheets(draft,lang)).toArrayBuffer(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',fileName(draft)+'.xlsx');
}
export async function createPDF(draft,lang='id'){
 const {jsPDF}=await import('jspdf'),{autoTable}=await import('jspdf-autotable');const doc=new jsPDF();const r=calculate(draft);
 const plain=s=>String(s).replace(/\u00a0/g,' ').replace(/→/g,' > ').replace(/[—–]/g,'-');
 doc.setFontSize(19);doc.text('Travel Dev | Internal HPP',14,20);doc.setFontSize(11);const title=doc.splitTextToSize(plain(draft.title||'Draft'),180);doc.text(title,14,29);let y=29+title.length*5;
 const meta=[`${tr(lang,'Klien','Client')}: ${draft.client||'-'}`,`Pax: ${draft.pax??'-'} | ${draft.arrival||'-'} | ${draft.days??'-'} ${tr(lang,'hari','days')}`,`Status: ${r.incomplete?'DRAFT / INCOMPLETE':'PRICED'}`];for(const line of meta){const lines=doc.splitTextToSize(plain(line),180);doc.text(lines,14,y);y+=lines.length*5;}
 autoTable(doc,{startY:y+5,head:[['Item','HPP / unit IDR','Qty','HPP IDR',`Selling ${draft.currency}`]],body:r.rows.map(row=>[plain(labels[lang][row.type]+' · '+description(row,lang)+(row.incomplete?'\nDRAFT / INCOMPLETE':'')),formatMoney(row.unit,'IDR',lang),row.factors.join(' x '),formatMoney(row.cost,'IDR',lang),formatMoney(row.selling,draft.currency,lang)].map(plain)),styles:{fontSize:8,cellPadding:3,overflow:'linebreak'},headStyles:{fillColor:[35,105,78]},columnStyles:{0:{cellWidth:70}},margin:{top:18,bottom:18}});
 y=(doc.lastAutoTable?.finalY||y)+10;if(y>245){doc.addPage();y=20;}doc.setFontSize(11);
 for(const line of [`Total HPP: ${formatMoney(r.cost,'IDR',lang)}`,`Total selling: ${formatMoney(r.total,draft.currency,lang)}`,`Final / pax: ${formatMoney(r.perPax,draft.currency,lang)}`,`Profit: ${formatMoney(r.profit,'IDR',lang)}`,pricingLabel(draft)]){doc.text(plain(line),14,y);y+=7;}
 doc.addPage();doc.setFontSize(15);doc.text(tr(lang,'Penawaran pelanggan','Client quotation'),14,20);doc.setFontSize(10);y=30;
 for(const line of quoteText(draft,'detail',lang).split('\n'))for(const part of doc.splitTextToSize(plain(line||' '),180)){if(y>275){doc.addPage();y=20;}doc.text(part,14,y);y+=5;}
 const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(120);doc.text(`Travel Dev | ${i} / ${pages}`,14,288);doc.setTextColor(0);}return doc;
}

export async function exportPDF(draft,lang='id'){(await createPDF(draft,lang)).save(fileName(draft)+'.pdf');}

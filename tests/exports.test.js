import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import writeExcelFile from 'write-excel-file/universal-single-thread';
import { workbookSheets,createPDF } from '../lib/exports.js';
import { newDraft,newItem } from '../lib/schema.js';
const draft={...newDraft(),title:'Batam golf 3D2N',client:'Ayu',pax:4,currency:'IDR',items:[{...newItem('hotel'),name:'Sample hotel',weekdayPrice:500000,rooms:2,nights:2},{...newItem('golf'),name:'Sample course'}]};
test('real XLSX export contains two sheets, numeric HPP cells and incomplete draft status',async()=>{const dir=await mkdtemp(join(tmpdir(),'travel-export-'));try{const file=join(dir,'package.xlsx');const buf=await writeExcelFile(workbookSheets(draft)).toArrayBuffer();await writeFile(file,Buffer.from(buf));const files=execFileSync('unzip',['-l',file],{encoding:'utf8'});assert(files.includes('xl/worksheets/sheet2.xml'));const sheet=execFileSync('unzip',['-p',file,'xl/worksheets/sheet1.xml'],{encoding:'utf8'});assert(sheet.includes('2000000'));const strings=execFileSync('unzip',['-p',file,'xl/sharedStrings.xml'],{encoding:'utf8'});assert(strings.includes('INCOMPLETE'));assert(strings.includes('Ayu'));}finally{await rm(dir,{recursive:true});}});
test('PDF export generates a multi-page document for long HPP and itinerary',async()=>{const long={...draft,items:Array.from({length:40},(_,i)=>({...draft.items[0],id:'hotel-'+i,name:'Hotel '+i})),itinerary:Array.from({length:80},(_,i)=>`Day ${i+1}: transfer and golf tour`).join('\n')};const doc=await createPDF(long);assert(doc.getNumberOfPages()>3);assert(doc.output().startsWith('%PDF-'));assert(doc.output().includes('Total HPP'));});

test('PDF separates internal figures from the detailed client quotation', async () => {
  const doc = await createPDF({
    ...draft, items: [draft.items[0]], itinerary: 'Tur kota', notes: 'Bawa paspor',
  });
  assert.equal(doc.getNumberOfPages(), 2);
  const [, internal, quote] = doc.internal.pages.map(page => page.join('\n'));
  assert.match(internal, /Total HPP/);
  assert.match(internal, /Markup: 15%/);
  assert.match(quote, /Penawaran perjalanan/);
  assert.match(quote, /Sample hotel/);
  assert.match(quote, /2\.300\.000/);
  assert.match(quote, /575\.000/);
  assert.match(quote, /Tur kota/);
  assert.match(quote, /Bawa paspor/);
  assert.doesNotMatch(quote, /HPP|Markup|Laba|2\.000\.000/);
});

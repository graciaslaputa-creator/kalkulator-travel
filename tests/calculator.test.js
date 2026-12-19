import test from 'node:test';
import assert from 'node:assert/strict';
import { draftSchema,newDraft,newItem } from '../lib/schema.js';
import { calculate,quoteText } from '../lib/calculator.js';
import { csvCell } from '../lib/exports.js';
const make=(type,values={})=>({...newItem(type),...values});
test('blank fields, zero prices and missing vendor names are valid drafts',()=>{
 const input={...newDraft(),pax:null,items:[make('hotel',{rooms:null,nights:0,weekdayPrice:''}),make('golf')]};const draft=draftSchema.parse(input);const r=calculate(draft);assert.equal(draft.items[0].weekdayPrice,null);assert.equal(r.missingPrices,2);assert(r.incomplete);assert.equal(r.perPax,null);assert.equal(r.cost,0);
});
test('hotel weekday/weekend, 2-way ferry, full transport and golf extras calculate exactly',()=>{
 const draft={...newDraft(),pax:12,currency:'IDR',markup:20,items:[make('hotel',{weekdayPrice:500000,weekendPrice:750000,rooms:4,nights:2}),make('ferry',{price:600000,pax:12}),make('transport',{service:'full',price:1200000,days:3,vehicles:99}),make('golf',{name:'Sample course',weekdayPrice:1000000,pax:12,caddie:true,caddiePrice:100000,buggy:true,buggyPrice:50000,insurance:true,insurancePrice:10000})]};
 const r=calculate(draft);assert.deepEqual(r.rows.map(x=>x.cost),[4000000,7200000,3600000,13920000]);assert.equal(r.cost,28720000);assert.equal(r.total,34464000);assert.equal(r.perPax,2872000);assert.equal(r.profit,5744000);assert(!r.incomplete);
 draft.items[0].dayType='weekend';assert.equal(calculate(draft).rows[0].cost,6000000);
});
test('transport transfers multiply vehicles OR pax, never hidden operating costs',()=>{
 const draft={...newDraft(),items:[make('transport',{price:250000,vehicles:2,pax:9})]};assert.equal(calculate(draft).cost,500000);draft.items[0].basis='pax';assert.equal(calculate(draft).cost,2250000);
});
test('incomplete golf extras flagged only when enabled; 0 is unpriced',()=>{
 const d={...newDraft(),items:[make('golf',{weekdayPrice:500000,pax:4,caddie:false,caddiePrice:0})]};assert(!calculate(d).incomplete);d.items[0].caddie=true;assert(calculate(d).incomplete);assert.equal(calculate(d).cost,2000000);
});
test('unselected hotel rate may remain blank',()=>{
 const d={...newDraft(),items:[make('hotel',{weekdayPrice:500000,weekendPrice:null})]};assert(!calculate(d).incomplete);d.items[0].dayType='weekend';assert(calculate(d).incomplete);
});
test('selling components sum to total in three currencies; per pax always total / pax',()=>{
 for(const currency of ['IDR','SGD','MYR']){const d={...newDraft(),currency,pax:7,items:[make('hotel',{weekdayPrice:100001,rooms:3,nights:2}),make('ferry',{price:456789,pax:7})]};const r=calculate(d);assert(Math.abs(r.total-r.rows.reduce((a,x)=>a+x.selling,0))<1e-8);assert.equal(r.perPax,r.total/7);}
});
test('client summary/detail contain all selected modules and exclude internal cost/profit',()=>{
 const d={...newDraft(),title:'Golf trip',client:'Ayu',pax:4,items:[make('hotel',{weekdayPrice:650000,rooms:2,nights:2}),make('ferry',{price:750000,pax:4}),make('transport',{price:900000,vehicles:1}),make('golf',{name:'Sample course',weekdayPrice:1000000,pax:4})]};
 for(const lang of ['id','en'])for(const mode of ['summary','detail']){const text=quoteText(d,mode,lang);assert(text.includes('Ayu'));for(const key of ['Hotel','Ferry','Golf','Sample course'])assert(text.includes(key));assert(!text.includes('Profit'));assert(!text.includes('650.000'));assert(text.includes(lang==='id'?'HARGA FINAL / PAX':'FINAL PRICE / PAX'));if(mode==='detail')assert(text.includes(' × '));}
 d.items[1].price=null;assert(quoteText(d).includes('DRAFT'));
});
test('schema rejects negative prices, fractional quantities, invalid dates, rates, duplicate IDs',()=>{
 for(const item of [make('hotel',{weekdayPrice:-1}),make('ferry',{pax:1.5})])assert(!draftSchema.safeParse({...newDraft(),items:[item]}).success);
 assert(!draftSchema.safeParse({...newDraft(),arrival:'2027-02-30'}).success);assert(!draftSchema.safeParse({...newDraft(),sgdRate:0}).success);
 const item=make('golf');assert(!draftSchema.safeParse({...newDraft(),items:[item,item]}).success);
});
test('CSV escaping protects formula-like text and quotes',()=>{assert.equal(csvCell('=SUM(A1:A2)'), '"\'=SUM(A1:A2)"');assert.equal(csvCell('A "quote"'), '"A ""quote"""');assert.equal(csvCell('plain'),'"plain"');});
test('invalid exchange rates do not produce non-finite client totals',()=>{const d={...newDraft(),sgdRate:0,items:[make('ferry',{price:100000,pax:2})]};const r=calculate(d);assert(r.incomplete);assert.equal(r.perPax,null);assert(Number.isFinite(r.total));assert(!quoteText(d).includes('Infinity'));});

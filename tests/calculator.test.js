import test from 'node:test';
import assert from 'node:assert/strict';
import { draftSchema,newDraft,newItem } from '../lib/schema.js';
import { calculate,quoteText } from '../lib/calculator.js';
import { csvCell,exportRows } from '../lib/exports.js';
import { migrateDraft } from '../lib/migrations.js';
const make=(type,values={})=>({...newItem(type),...values});
test('markup and gross up use different bases and preserve cost',()=>{
 const d={...newDraft(),currency:'IDR',pax:2,markup:20,margin:20,items:[make('ferry',{price:1000000,pax:1})]};
 assert.equal(calculate(d).total,1200000);
 d.pricingMethod='grossUp';const r=calculate(d);
 assert.equal(r.cost,1000000);assert.equal(r.total,1250000);assert.equal(r.profit,250000);assert.equal(r.perPax,625000);assert(!r.incomplete);
 assert.equal(exportRows(d,'id')[0][6],1250000);
 assert(quoteText(d).includes('1.250.000'));assert(!quoteText(d).includes('1.000.000'));
 d.margin=0;assert.equal(calculate(d).total,1000000);
 d.margin=99.99;assert(!calculate(d).pricingInvalid);assert(Number.isFinite(calculate(d).total));
});
test('invalid gross up percentages are rejected and never yield infinite prices',()=>{
 for(const margin of [null,-1,100,101,Infinity,NaN]){
  const d={...newDraft(),pricingMethod:'grossUp',margin,items:[make('ferry',{price:1000000})]};
  assert(!draftSchema.safeParse(d).success);const r=calculate(d);assert(r.incomplete);assert(r.pricingInvalid);assert.equal(r.perPax,null);assert.equal(r.profit,null);assert(Number.isFinite(r.total));
 }
});
test('gross up component rounding reconciles in every selling currency',()=>{
 for(const currency of ['IDR','SGD','MYR']){
  const d={...newDraft(),currency,pricingMethod:'grossUp',margin:23.5,pax:7,items:[make('hotel',{weekdayPrice:123456,rooms:3,nights:2}),make('transport',{price:250001,vehicles:2,days:3})]};
  const r=calculate(d),scale=currency==='IDR'?1:100;
  for(const row of r.rows)assert.equal(row.selling,Math.round(row.cost/0.765/r.rate*scale)/scale);
  assert.equal(r.total,r.rows.reduce((sum,row)=>sum+row.sellingMinor,0)/scale);assert.equal(r.perPax,r.total/7);
 }
});
test('drafts without pricing options keep markup totals',()=>{
 const {pricingMethod,margin,...old}={...newDraft(),currency:'IDR',markup:20,items:[make('ferry',{price:1000000})]};
 const parsed=draftSchema.parse(old);assert.equal(parsed.pricingMethod,'markup');assert.equal(calculate(old).total,1200000);assert.equal(calculate(parsed).total,1200000);
});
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
test('transport days multiply vehicle and pax costs, selling prices and export factors',()=>{
 for(const basis of ['vehicle','pax']){
  const d={...newDraft(),currency:'IDR',markup:20,pax:4,items:[make('transport',{basis,price:250000,vehicles:2,pax:4,days:3})]};
  const r=calculate(d),cost=basis==='vehicle'?1500000:3000000;
  assert.equal(r.cost,cost);assert.equal(r.total,cost*1.2);assert.equal(r.perPax,cost*1.2/4);
  assert.deepEqual(r.rows[0].factors,[basis==='vehicle'?2:4,3]);
  assert.equal(exportRows(d,'id')[0][4],basis==='vehicle'?'2 × 3':'4 × 3');
  for(const mode of ['summary','detail']){assert(quoteText(d,mode,'id').includes('3 hari'));assert(quoteText(d,mode,'en').includes('3 days'));}
  for(const days of [null,0]){d.items[0].days=days;assert(calculate(d).incomplete);assert.equal(calculate(d).cost,0);}
 }
});
test('legacy transfer migration preserves totals and full-service days',()=>{
 const old={...newDraft(),schemaVersion:1,items:[make('transport',{price:250000,vehicles:2,days:5}),make('transport',{service:'full',price:1000000,days:3})]};
 const migrated=draftSchema.parse(old);
 assert.equal(migrated.schemaVersion,2);assert.equal(migrated.items[0].days,1);assert.equal(migrated.items[1].days,3);
 assert.equal(old.items[0].days,5);assert.equal(calculate(old).cost,3500000);assert.equal(calculate(migrated).cost,3500000);
 assert.deepEqual(migrateDraft(migrated),migrated);
 const {schemaVersion,...unversioned}=old;assert.equal(draftSchema.parse(unversioned).items[0].days,1);
 migrated.items[0].days=2;assert.equal(calculate(draftSchema.parse(migrated)).cost,4000000);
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

test('gross up uses item, category and global margins in order, including explicit zero', () => {
 const draft = draftSchema.parse({
  ...newDraft(), currency:'IDR', pricingMethod:'grossUp', marginMode:'component', margin:20,
  categoryMargins:{hotel:15, ferry:10, golf:null},
  items:[
   make('hotel',{weekdayPrice:850000}),
   make('hotel',{weekdayPrice:820000,marginOverride:18}),
   make('ferry',{price:900000}),
   make('golf',{weekdayPrice:800000}),
   make('transport',{price:500000,marginOverride:0}),
  ],
 });
 const result = calculate(draft);
 assert.deepEqual(result.rows.map(r=>r.appliedPercent),[15,18,10,20,0]);
 assert.deepEqual(result.rows.map(r=>r.selling),[1000000,1000000,1000000,1000000,500000]);
 assert.equal(result.profit,630000);
 assert(Math.abs(result.actualMargin-14)<1e-10);
 assert.deepEqual(exportRows(draft,'id')[1].slice(7),[18,180000]);
 assert(!/profit|margin|gross up/i.test(quoteText(draft,'detail')));
 draft.items[1].marginOverride=null;
 assert.equal(calculate(draft).rows[1].appliedPercent,15);
 draft.marginMode='global';
 assert(calculate(draft).rows.every(r=>r.appliedPercent===20));
 draft.marginMode='component';
 draft.pricingMethod='markup';
 assert.equal(calculate(draft).total,Math.round(result.cost*1.15));
});

test('invalid category or item margins prevent pricing and saving', () => {
 for(const value of [-1,100,Infinity,NaN]){
  for(const item of [true,false]){
   const draft={...newDraft(),pricingMethod:'grossUp',marginMode:'component',
    categoryMargins:{hotel:item?15:value},items:[make('hotel',{weekdayPrice:1000,marginOverride:item?value:null})]};
   assert(!draftSchema.safeParse(draft).success);
   assert(calculate(draft).pricingInvalid);
  }
 }
});

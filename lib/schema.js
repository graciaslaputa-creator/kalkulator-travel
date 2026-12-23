import { z } from 'zod';
import { migrateDraft } from './migrations.js';
const text = z.string().max(4000).nullish().transform(v=>v??'');
const money = z.union([z.number().finite().min(0).max(1e12),z.literal(''),z.null()]).optional().transform(v=>v===''||v==null?null:v);
const qty = z.union([z.number().int().min(0).max(10000),z.literal(''),z.null()]).optional().transform(v=>v===''||v==null?null:v);
const margin = z.number().finite().min(0).max(99.99);
export const pricingSchema = z.object({
  pricingMethod:z.enum(['markup','grossUp']).default('markup'),
  markup:z.number().finite().min(0).max(100).default(15),
  margin:margin.default(15),
  marginMode:z.enum(['global','component']).default('global'),
  categoryMargins:z.object({
    hotel:margin.nullish(), ferry:margin.nullish(), transport:margin.nullish(), golf:margin.nullish()
  }).default({}),
});
const common = {marginOverride:margin.nullish(),id:z.string().min(1).max(100), vendorId:z.string().max(100).nullable().optional(), name:text, notes:text};
const hotel = z.object({...common,type:z.literal('hotel'),dayType:z.enum(['weekday','weekend']).default('weekday'),weekdayPrice:money,weekendPrice:money,rooms:qty,nights:qty,roomType:text});
const ferry = z.object({...common,type:z.literal('ferry'),trip:z.enum(['one','round']).default('round'),price:money,pax:qty,originCountry:text,originPort:text,destinationCountry:text,destinationPort:text});
const golf = z.object({...common,type:z.literal('golf'),dayType:z.enum(['weekday','weekend']).default('weekday'),weekdayPrice:money,weekendPrice:money,holes:qty,pax:qty,caddie:z.boolean().default(false),caddiePrice:money,buggy:z.boolean().default(false),buggyPrice:money,insurance:z.boolean().default(false),insurancePrice:money});
const transport = z.object({...common,type:z.literal('transport'),service:z.enum(['transfer','full']).default('transfer'),basis:z.enum(['vehicle','pax']).default('vehicle'),price:money,vehicles:qty,pax:qty,days:qty,capacity:qty,route:text});
export const draftSchema = z.preprocess(migrateDraft,z.object({
  schemaVersion:z.literal(2).default(2),title:text,client:text,origin:text,preparedBy:text,
  arrival:z.union([z.literal(''),z.iso.date()]).default(''),days:qty,pax:qty,
  currency:z.enum(['IDR','SGD','MYR']).default('SGD'),sgdRate:z.number().finite().positive().max(1e9).default(14184),myrRate:z.number().finite().positive().max(1e9).default(3200),
  ...pricingSchema.shape,itinerary:text,notes:text,
  items:z.array(z.discriminatedUnion('type',[hotel,ferry,golf,transport])).max(100).default([])
}).superRefine((v,ctx)=>{if(new Set(v.items.map(i=>i.id)).size!==v.items.length)ctx.addIssue({code:'custom',message:'ID komponen harus unik.',path:['items']});}));
export function newItem(type,id=globalThis.crypto.randomUUID()) {
  const common={id,type,name:'',notes:'',vendorId:null};
  if(type==='hotel')return {...common,dayType:'weekday',weekdayPrice:null,weekendPrice:null,rooms:1,nights:1,roomType:''};
  if(type==='ferry')return {...common,trip:'round',price:null,pax:1,originCountry:'Singapore',originPort:'',destinationCountry:'Indonesia',destinationPort:''};
  if(type==='golf')return {...common,dayType:'weekday',weekdayPrice:null,weekendPrice:null,holes:18,pax:1,caddie:false,caddiePrice:null,buggy:false,buggyPrice:null,insurance:false,insurancePrice:null};
  return {...common,service:'transfer',basis:'vehicle',price:null,vehicles:1,pax:1,days:1,capacity:null,route:''};
}
export function newDraft(){return {schemaVersion:2,title:'',client:'',origin:'',preparedBy:'',arrival:'',days:1,pax:1,currency:'SGD',sgdRate:14184,myrRate:3200,...pricingSchema.parse({}),itinerary:'',notes:'',items:[]};}

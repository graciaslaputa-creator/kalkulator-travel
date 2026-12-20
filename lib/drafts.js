import { ObjectId } from 'mongodb';
import { draftSchema } from './schema.js';
import { calculate } from './calculator.js';
export function ownerFilter(ownerId,id){return {ownerId:new ObjectId(ownerId),...(id?{_id:new ObjectId(id)}:{})};}
export function draftRecord(input){const data=draftSchema.parse(input);const result=calculate(data);return {data,status:result.incomplete?'draft':'priced',totals:{costIDR:result.cost,sell:result.total,currency:data.currency,perPax:result.perPax,missingPrices:result.missingPrices},schemaVersion:data.schemaVersion};}
export function serialize(doc){return {...doc,_id:doc._id.toString(),ownerId:undefined,createdAt:doc.createdAt?.toISOString(),updatedAt:doc.updatedAt?.toISOString()};}
export async function saveDraft(db,ownerId,input,id,version){
 const record=draftRecord(input),now=new Date();
 if(!id){const doc={...record,ownerId:new ObjectId(ownerId),version:1,createdAt:now,updatedAt:now};const r=await db.collection('drafts').insertOne(doc);return serialize({...doc,_id:r.insertedId});}
 const updated=await db.collection('drafts').findOneAndUpdate({...ownerFilter(ownerId,id),version},{$set:{...record,updatedAt:now},$inc:{version:1}},{returnDocument:'after'});
 return updated?serialize(updated):null;
}

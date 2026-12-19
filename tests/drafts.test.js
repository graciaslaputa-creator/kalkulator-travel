import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { ownerFilter,draftRecord } from '../lib/drafts.js';
import { newDraft,newItem } from '../lib/schema.js';
test('owner filters always scope list and draft access to authenticated account',()=>{const owner=new ObjectId(),id=new ObjectId();const filter=ownerFilter(owner.toString(),id.toString());assert.equal(filter.ownerId.toString(),owner.toString());assert.equal(filter._id.toString(),id.toString());assert(ownerFilter(owner.toString()).ownerId);});
test('server recomputes totals and ignores forged status, owner and amounts',()=>{const d={...newDraft(),items:[{...newItem('ferry'),price:100000,pax:2}],ownerId:'fake',status:'admin',totals:{sell:1}};const record=draftRecord(d);assert.equal(record.totals.costIDR,200000);assert(!('ownerId'in record.data));assert.equal(record.status,'priced');});
test('blank server draft saves with missing pricing status',()=>{const record=draftRecord({...newDraft(),items:[newItem('hotel')]});assert.equal(record.status,'draft');assert.equal(record.totals.missingPrices,1);});

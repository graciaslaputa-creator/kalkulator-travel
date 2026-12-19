// Disposable local visual-review fixture. Not a production account or an auth bypass.
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient } from 'mongodb';
import { hash } from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { newDraft,newItem } from '../lib/schema.js';
import { saveDraft } from '../lib/drafts.js';
const mongo=await MongoMemoryServer.create(),client=new MongoClient(mongo.getUri());await client.connect();
const db=client.db('travel_preview'),user=await db.collection('users').insertOne({email:'preview@example.test',name:'Preview Team',passwordHash:await hash('PreviewOnly-Travel2027!',12),disabled:false});
const draft={...newDraft(),title:'Batam 3D2N Golf & Leisure',client:'Sarah Tan',origin:'Singapore',preparedBy:'Preview Team',arrival:'2027-03-12',days:3,pax:12,items:[{...newItem('hotel'),name:'Sample City Hotel',weekdayPrice:850000,rooms:4,nights:2,roomType:'Triple sharing'},{...newItem('ferry'),name:'Ferry operator',price:750000,pax:12,originPort:'HarbourFront',destinationPort:'Batam Centre'},{...newItem('transport'),name:'Toyota Hiace',service:'full',price:1500000,days:3,capacity:14},{...newItem('golf'),name:'Sample Golf Course',pax:12,holes:18}]};await saveDraft(db,user.insertedId.toString(),draft);
const app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','4388'],{env:{...process.env,MONGODB_URI:mongo.getUri(),MONGODB_DB:'travel_preview',AUTH_SECRET:randomBytes(48).toString('base64'),APP_URL:'http://127.0.0.1:4388'},stdio:'inherit'});
console.log('Disposable preview: http://127.0.0.1:4388 | preview@example.test | PreviewOnly-Travel2027!');
await new Promise(resolve=>{process.once('SIGINT',resolve);process.once('SIGTERM',resolve);app.once('exit',resolve);});app.kill('SIGTERM');await client.close();await mongo.stop();

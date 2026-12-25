import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoClient,ObjectId } from 'mongodb';
import { hash } from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { newDraft,newItem } from '../lib/schema.js';
const server=await MongoMemoryServer.create();
const client=new MongoClient(server.getUri());await client.connect();const db=client.db('travel_dev_test');
const accounts=[{_id:new ObjectId(),email:'a@example.test',name:'A'},{_id:new ObjectId(),email:'b@example.test',name:'B'}];
const password=randomBytes(12).toString('hex');for(const a of accounts)await db.collection('users').insertOne({...a,passwordHash:await hash(password,12)});
const port=4389,base=`http://127.0.0.1:${port}`;
let output='';const app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env:{...process.env,MONGODB_URI:server.getUri(),MONGODB_DB:'travel_dev_test',AUTH_SECRET:randomBytes(48).toString('base64'),APP_URL:base,ADMIN_EMAIL:accounts[1].email},stdio:['ignore','pipe','pipe']});app.stdout.on('data',b=>output+=b);app.stderr.on('data',b=>output+=b);
try{
 let ready=false;for(let i=0;i<80;i++){try{const r=await fetch(base+'/login');if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}assert(ready,'Application failed to start: '+output);
 console.log(base,accounts[1].email,password);
 await new Promise(resolve=>process.stdin.once('data',resolve));
}finally{app.kill('SIGTERM');await new Promise(resolve=>{if(app.exitCode!==null)resolve();else app.once('exit',resolve);});await client.close();await server.stop();}

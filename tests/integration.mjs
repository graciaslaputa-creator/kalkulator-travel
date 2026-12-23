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
const password='Internal test password 2027!';for(const a of accounts)await db.collection('users').insertOne({...a,passwordHash:await hash(password,12)});
const port=4387,base=`http://127.0.0.1:${port}`;
let output='';const app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env:{...process.env,MONGODB_URI:server.getUri(),MONGODB_DB:'travel_dev_test',AUTH_SECRET:randomBytes(48).toString('base64'),APP_URL:base},stdio:['ignore','pipe','pipe']});app.stdout.on('data',b=>output+=b);app.stderr.on('data',b=>output+=b);
try{
 let ready=false;for(let i=0;i<80;i++){try{const r=await fetch(base+'/login');if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}assert(ready,'Application failed to start: '+output);
 async function request(path,{cookie,method='GET',body,origin=base}={}){const response=await fetch(base+path,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(method!=='GET'?{Origin:origin,'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});return response;}
 async function login(email){const r=await request('/api/auth/login',{method:'POST',body:{email,password}});assert.equal(r.status,200);const cookie=r.headers.get('set-cookie');assert(cookie.includes('HttpOnly'));assert(cookie.includes('SameSite=lax'));assert(cookie.includes('Secure'));return cookie.split(';')[0];}
 assert.equal((await request('/api/drafts')).status,401);
 assert.equal((await request('/api/auth/login',{method:'POST',origin:'https://attacker.example',body:{email:accounts[0].email,password}})).status,403);
 const cookieA=await login(accounts[0].email),cookieB=await login(accounts[1].email);
 const settings={pricingMethod:'grossUp',marginMode:'component',categoryMargins:{hotel:17.25,ferry:10}};
 const saveDefaults=(cookie,body)=>request('/api/pricing',{cookie,method:'PUT',body});
 assert.equal((await saveDefaults(null,settings)).status,401);
 assert.equal((await saveDefaults(cookieA,{...settings,categoryMargins:{hotel:100}})).status,400);
 assert.equal((await saveDefaults(cookieA,settings)).status,200);
 assert((await (await request('/',{cookie:cookieA})).text()).includes('17.25'));
 assert(!(await (await request('/',{cookie:cookieB})).text()).includes('17.25'));
 const blank={...newDraft(),title:'Pending vendor',client:'Alice',pax:12,items:[newItem('hotel'),newItem('golf')]};
 let response=await request('/api/drafts',{cookie:cookieA,method:'POST',body:blank});assert.equal(response.status,201);const created=(await response.json()).draft;assert.equal(created.status,'draft');assert.equal(created.totals.missingPrices,2);
 const listA=await (await request('/api/drafts',{cookie:cookieA})).json();assert.equal(listA.drafts.length,1);
 const listB=await (await request('/api/drafts',{cookie:cookieB})).json();assert.equal(listB.drafts.length,0);
 assert.equal((await request('/api/drafts/'+created._id,{cookie:cookieB})).status,404);
 assert.equal((await request('/api/drafts/'+created._id,{cookie:cookieB,method:'PUT',body:{data:blank,version:1}})).status,409);
 assert.equal((await request('/api/drafts/'+created._id,{cookie:cookieB,method:'DELETE'})).status,404);
 const priced={...blank,items:[{...newItem('hotel'),weekdayPrice:500000,rooms:4,nights:2}]};
 response=await request('/api/drafts/'+created._id,{cookie:cookieA,method:'PUT',body:{data:priced,version:1}});assert.equal(response.status,200);const updated=(await response.json()).draft;assert.equal(updated.totals.costIDR,4000000);assert.equal(updated.version,2);
 assert.equal((await request('/api/drafts/'+created._id,{cookie:cookieA,method:'PUT',body:{data:blank,version:1}})).status,409);
 response=await request('/api/drafts/'+created._id,{cookie:cookieA});assert.equal((await response.json()).draft.data.items[0].weekdayPrice,500000);
 assert.equal((await request('/api/drafts',{cookie:cookieA,method:'POST',body:{...blank,sgdRate:0}})).status,400);
 const page=await (await request('/',{cookie:cookieA})).text();assert(page.includes('Travel'));assert(page.includes('Akses cepat'));assert(!page.includes('Rp1.500.000'));
 assert.equal((await request('/api/auth/logout',{cookie:cookieA,method:'POST'})).status,200);
 assert.equal((await request('/api/drafts',{cookie:cookieA})).status,401);
 for(let i=0;i<11;i++){response=await request('/api/auth/login',{method:'POST',body:{email:'rate@example.test',password:'wrong'}});}assert.equal(response.status,429);
 console.log('PASS: production HTTP login, secure cookie, CSRF origin checks, draft save/reload, incomplete pricing, account isolation, conflict checks, logout revocation and login throttling.');
}finally{app.kill('SIGTERM');await new Promise(resolve=>{if(app.exitCode!==null)resolve();else app.once('exit',resolve);});await client.close();await server.stop();}

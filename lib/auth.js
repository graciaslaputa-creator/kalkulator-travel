import { authTiming } from './auth-timing.js';
import { idleMs } from './session.js';
import { cookies, headers } from 'next/headers';
import { SignJWT,jwtVerify } from 'jose';
import { randomUUID } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { database,isConfigured } from './mongodb.js';
export const cookieName='travel_dev_session';
const secret=()=>new TextEncoder().encode(process.env.AUTH_SECRET);
export function isAdmin(email) {
 return Boolean(email && email === process.env.ADMIN_EMAIL?.trim().toLowerCase());
}
export async function createSession(user){
 const db=await database(),id=randomUUID(),expiresAt=new Date(Date.now()+8*60*60*1000);
 await db.collection('sessions').insertOne({_id:id,userId:user._id,expiresAt,idleAt:new Date(Date.now()+idleMs),revision:user.revision??0});
 const token=await new SignJWT({sid:id}).setProtectedHeader({alg:'HS256'}).setSubject(user._id.toString()).setIssuer('travel-dev').setAudience('travel-dev').setIssuedAt().setExpirationTime('8h').sign(secret());
 return {token,expiresAt};
}
export async function currentUser(){
 if(!isConfigured())return null;
 const token=(await cookies()).get(cookieName)?.value;if(!token)return null;
 const timing = authTiming('currentUser');
 let stage = 'verify';
 try {
  const {payload}=await jwtVerify(token,secret(),{algorithms:['HS256'],issuer:'travel-dev',audience:'travel-dev'});
  if(!ObjectId.isValid(payload.sub)||typeof payload.sid!=='string')return null;
  timing.mark('verify');
  stage = 'connect';
  const db = await database();
  timing.mark('connect');
  stage = 'sessionAndUser';
  const [session] = await db.collection('sessions').aggregate([
    { $match: { _id: payload.sid, userId: new ObjectId(payload.sub), expiresAt: { $gt: new Date() }, idleAt: { $gt: new Date() } } },
    { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    { $match: { 'user.disabled': { $ne: true }, $expr: { $eq: ['$revision', { $ifNull: ['$user.revision', 0] }] } } },
    { $project: { idleAt: 1, expiresAt: 1, userId: 1, email: '$user.email', name: '$user.name', pricingDefaults: '$user.pricingDefaults' } },
  ]).toArray();
  timing.mark('sessionAndUser');
  if (!session) return null;
  // A tab left open across a change of account must never save into the new account.
  const expected = (await headers()).get('x-workspace-user');
  if (expected && expected !== payload.sub) return null;
  return { admin: isAdmin(session.email), idleAt: session.idleAt, expiresAt: session.expiresAt, id: session.userId.toString(), email: session.email, name: session.name,
    pricingDefaults: session.pricingDefaults, sessionId: payload.sid };
 } catch {
  return null;
 } finally {
  timing.finish(stage);
 }
}
export function cookieOptions(expires){return {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',expires};}

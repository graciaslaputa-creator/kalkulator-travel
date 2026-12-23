import { cookies } from 'next/headers';
import { SignJWT,jwtVerify } from 'jose';
import { randomUUID } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { database,isConfigured } from './mongodb.js';
export const cookieName='travel_dev_session';
const secret=()=>new TextEncoder().encode(process.env.AUTH_SECRET);
export async function createSession(user){
 const db=await database(),id=randomUUID(),expiresAt=new Date(Date.now()+8*60*60*1000);
 await db.collection('sessions').insertOne({_id:id,userId:user._id,expiresAt});
 const token=await new SignJWT({sid:id}).setProtectedHeader({alg:'HS256'}).setSubject(user._id.toString()).setIssuer('travel-dev').setAudience('travel-dev').setIssuedAt().setExpirationTime('8h').sign(secret());
 return {token,expiresAt};
}
export async function currentUser(){
 if(!isConfigured())return null;
 const token=(await cookies()).get(cookieName)?.value;if(!token)return null;
 try{
  const {payload}=await jwtVerify(token,secret(),{algorithms:['HS256'],issuer:'travel-dev',audience:'travel-dev'});
  if(!ObjectId.isValid(payload.sub)||typeof payload.sid!=='string')return null;
  const db=await database();
  const session=await db.collection('sessions').findOne({_id:payload.sid,userId:new ObjectId(payload.sub),expiresAt:{$gt:new Date()}});if(!session)return null;
  const user=await db.collection('users').findOne({_id:session.userId,disabled:{$ne:true}},{projection:{passwordHash:0}});
  return user?{id:user._id.toString(),email:user.email,name:user.name,pricingDefaults:user.pricingDefaults,sessionId:payload.sid}:null;
 }catch{return null;}
}
export function cookieOptions(expires){return {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',expires};}

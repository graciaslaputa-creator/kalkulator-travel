import { logActivity } from '../../../../lib/activity.js';
import { authTiming } from '../../../../lib/auth-timing.js';
import { compare } from 'bcryptjs';
import { z } from 'zod';
import { database,isConfigured } from '../../../../lib/mongodb.js';
import { createSession,cookieName,cookieOptions } from '../../../../lib/auth.js';
import { json,sameOrigin,readJSON,failure } from '../../../../lib/http.js';
export const runtime='nodejs';
export async function POST(request){
 if(!sameOrigin(request))return json({error:'Permintaan tidak diizinkan.'},403);
 if(!isConfigured())return json({error:'Database dan autentikasi belum dikonfigurasi.'},503);
 const timing=authTiming('login');
 let stage='login.connect';
 try{
  const parsed=z.object({email:z.email().max(254),password:z.string().min(1).max(128)}).safeParse(await readJSON(request));
  if(!parsed.success)return json({error:'Email atau kata sandi tidak valid.'},400);
  const {password}=parsed.data,email=parsed.data.email.toLowerCase().trim();
  timing.mark('request');
  const db=await database();
  timing.mark('connect');
  stage='login.rate-limit';
  const bucket=Math.floor(Date.now()/(15*60*1000));
  const limit=await db.collection('loginLimits').findOneAndUpdate({_id:`${email}:${bucket}`},{$inc:{attempts:1},$setOnInsert:{expiresAt:new Date(Date.now()+30*60*1000)}},{upsert:true,returnDocument:'after'});
  if(limit.attempts>10)return json({error:'Terlalu banyak percobaan. Coba lagi dalam 15 menit.'},429);
  timing.mark('rateLimit');
  stage='login.find-user';
  const user=await db.collection('users').findOne({email,disabled:{$ne:true}},{projection:{passwordHash:1,revision:1}});
  // Fixed valid bcrypt hash avoids skipping the password work for unknown accounts.
  const hash=user?.passwordHash||'$2b$12$7W7Hfd5sDflD4tV7zxpEdeDkEpHgq1qJpc/Kj5C1E4GqjZgoY7NeC';
  timing.mark('findUser');
  stage='login.verify-password';
  const valid=await compare(password,hash);
  timing.mark('password');
  if(!user||!valid)return json({error:'Email atau kata sandi salah.'},401);
  stage='login.create-session';
  const session=await createSession(user),response=json({ok:true});
  await logActivity(db,{email},'Masuk');
  timing.mark('session');
  stage='login.set-cookie';
  response.cookies.set(cookieName,session.token,cookieOptions(session.expiresAt));return response;
 }catch(error){return failure(error,stage);}
 finally{timing.finish(stage);}
}

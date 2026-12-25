import { logActivity } from '../../../../lib/activity.js';
import { ObjectId } from 'mongodb';
import { currentUser } from '../../../../lib/auth.js';
import { database } from '../../../../lib/mongodb.js';
import { ownerFilter,saveDraft,serialize } from '../../../../lib/drafts.js';
import { json,sameOrigin,readJSON,failure } from '../../../../lib/http.js';
export const runtime='nodejs';
async function context(params){const user=await currentUser(),{id}=await params;return {user,id,valid:ObjectId.isValid(id)};}
export async function GET(request,{params}){
 const {user,id,valid}=await context(params);if(!user)return json({error:'Silakan login kembali.'},401);if(!valid)return json({error:'Draft tidak ditemukan.'},404);
 try{const doc=await (await database()).collection('drafts').findOne(ownerFilter(user.id,id));return doc?json({draft:serialize(doc)}):json({error:'Draft tidak ditemukan.'},404);}catch(error){return failure(error);}
}
export async function PUT(request,{params}){
 if(!sameOrigin(request))return json({error:'Permintaan tidak diizinkan.'},403);
 const {user,id,valid}=await context(params);if(!user)return json({error:'Silakan login kembali.'},401);if(!valid)return json({error:'Draft tidak ditemukan.'},404);
 try{const body=await readJSON(request);if(!Number.isInteger(body.version)||body.version<1)return json({error:'Versi draft tidak valid.'},400);const db=await database(),draft=await saveDraft(db,user.id,body.data,id,body.version);if(draft)await logActivity(db,user,'Menyimpan draft',id);return draft?json({draft}):json({error:'Draft sudah berubah atau tidak tersedia. Muat ulang draft sebelum menyimpan.'},409);}catch(error){if(error?.name==='ZodError')return json({error:'Periksa data dan nilai angka yang dimasukkan.',issues:error.issues},400);return failure(error);}
}
export async function DELETE(request,{params}){
 if(!sameOrigin(request))return json({error:'Permintaan tidak diizinkan.'},403);
 const {user,id,valid}=await context(params);if(!user)return json({error:'Silakan login kembali.'},401);if(!valid)return json({error:'Draft tidak ditemukan.'},404);
 try{const db=await database(),result=await db.collection('drafts').deleteOne(ownerFilter(user.id,id));if(result.deletedCount)await logActivity(db,user,'Menghapus draft',id);return result.deletedCount?json({ok:true}):json({error:'Draft tidak ditemukan.'},404);}catch(error){return failure(error);}
}

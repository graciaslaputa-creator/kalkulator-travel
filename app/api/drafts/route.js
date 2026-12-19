import { currentUser } from '../../../lib/auth.js';
import { database } from '../../../lib/mongodb.js';
import { ownerFilter,saveDraft,serialize } from '../../../lib/drafts.js';
import { json,sameOrigin,readJSON,failure } from '../../../lib/http.js';
export const runtime='nodejs';
export async function GET(){
 const user=await currentUser();if(!user)return json({error:'Silakan login kembali.'},401);
 try{const db=await database();const docs=await db.collection('drafts').find(ownerFilter(user.id),{projection:{'data.items':0,'data.itinerary':0,'data.notes':0}}).sort({updatedAt:-1}).limit(200).toArray();return json({drafts:docs.map(serialize)});}catch(error){return failure(error);}
}
export async function POST(request){
 if(!sameOrigin(request))return json({error:'Permintaan tidak diizinkan.'},403);
 const user=await currentUser();if(!user)return json({error:'Silakan login kembali.'},401);
 try{return json({draft:await saveDraft(await database(),user.id,await readJSON(request))},201);}catch(error){if(error?.name==='ZodError')return json({error:'Periksa data dan nilai angka yang dimasukkan.',issues:error.issues},400);return failure(error);}
}

import { logActivity } from '../../../../lib/activity.js';
import { currentUser,cookieName,cookieOptions } from '../../../../lib/auth.js';
import { database } from '../../../../lib/mongodb.js';
import { json,sameOrigin,failure } from '../../../../lib/http.js';
export async function POST(request){
 if(!sameOrigin(request))return json({error:'Permintaan tidak diizinkan.'},403);
 try{const user=await currentUser();if(user){const db=await database();await db.collection('sessions').deleteOne({_id:user.sessionId});await logActivity(db,user,'Keluar');}const response=json({ok:true});response.cookies.set(cookieName,'',cookieOptions(new Date(0)));return response;}catch(error){return failure(error);}
}

import { currentUser,cookieName,cookieOptions } from '../../../../lib/auth.js';
import { database } from '../../../../lib/mongodb.js';
import { json,sameOrigin,failure } from '../../../../lib/http.js';
export async function POST(request){
 if(!sameOrigin(request))return json({error:'Permintaan tidak diizinkan.'},403);
 try{const user=await currentUser();if(user)await (await database()).collection('sessions').deleteOne({_id:user.sessionId});const response=json({ok:true});response.cookies.set(cookieName,'',cookieOptions(new Date(0)));return response;}catch(error){return failure(error);}
}

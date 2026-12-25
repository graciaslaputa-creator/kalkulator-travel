import { redirect } from 'next/navigation';
import { currentUser } from '../lib/auth.js';
import Workspace from '../components/Workspace.js';
export const dynamic='force-dynamic';
export default async function Page(){const user=await currentUser();if(!user)redirect('/login');return <Workspace user={{id:user.id,admin:user.admin,idleAt:user.idleAt.getTime(),expiresAt:user.expiresAt.getTime(),serverTime:Date.now(),name:user.name,email:user.email,pricingDefaults:user.pricingDefaults}}/>;}

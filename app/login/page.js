import { redirect } from 'next/navigation';
import { currentUser } from '../../lib/auth.js';
import { isConfigured } from '../../lib/mongodb.js';
import LoginForm from '../../components/LoginForm.js';
export const dynamic='force-dynamic';
export default async function LoginPage(){if(await currentUser())redirect('/');return <LoginForm configured={isConfigured()}/>;}

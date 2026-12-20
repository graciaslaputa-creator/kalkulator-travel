import nextEnv from '@next/env';
import { MongoClient } from 'mongodb';

nextEnv.loadEnvConfig(process.cwd(),false);
const errors=[];
const {MONGODB_URI,MONGODB_DB,AUTH_SECRET,APP_URL}=process.env;
if(!MONGODB_URI)errors.push('Isi MONGODB_URI dengan koneksi database akun Anda.');
else{
 try{new MongoClient(MONGODB_URI);}catch{errors.push('Format MONGODB_URI tidak valid.');}
}
if(!MONGODB_DB?.trim())errors.push('Isi MONGODB_DB dengan nama database yang menyimpan akun Anda.');
if(!AUTH_SECRET||AUTH_SECRET.length<32)errors.push('AUTH_SECRET harus berisi minimal 32 karakter.');
try{
 const url=new URL(APP_URL);
 if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash||['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw new Error();
}catch{errors.push('APP_URL harus berupa URL HTTPS deployment, tanpa path, query, atau fragment.');}
if(errors.length){
 console.error('Konfigurasi deployment belum lengkap:\n'+errors.map(message=>'- '+message).join('\n'));
 process.exitCode=1;
}else{
 console.log('Format konfigurasi deployment valid. Koneksi database dan login perlu diuji setelah deploy.');
}

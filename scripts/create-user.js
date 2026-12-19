import nextEnv from '@next/env';
import { hash } from 'bcryptjs';
import { MongoClient } from 'mongodb';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
nextEnv.loadEnvConfig(process.cwd());
if(!process.env.MONGODB_URI){console.error('Isi MONGODB_URI di .env.local terlebih dahulu.');process.exit(1);}
let muted=false;const output=new Writable({write(chunk,encoding,callback){if(!muted)process.stdout.write(chunk);callback();}});
const rl=createInterface({input:process.stdin,output,terminal:Boolean(process.stdin.isTTY)});
const ask=prompt=>new Promise(resolve=>rl.question(prompt,resolve));
const name=(await ask('Nama: ')).trim();const email=(await ask('Email: ')).trim().toLowerCase();
process.stdout.write('Kata sandi (minimal 12 karakter): ');muted=true;const password=await ask('');muted=false;process.stdout.write('\n');rl.close();
if(!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!name||password.length<12||Buffer.byteLength(password)>72){console.error('Nama/email tidak valid atau kata sandi harus 12 karakter hingga 72 byte.');process.exit(1);}
const client=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000});
try{await client.connect();const db=client.db(process.env.MONGODB_DB||'travel_dev');await db.collection('users').createIndex({email:1},{unique:true});await db.collection('drafts').createIndex({ownerId:1,updatedAt:-1});await db.collection('sessions').createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection('loginLimits').createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection('users').insertOne({name,email,passwordHash:await hash(password,12),createdAt:new Date(),disabled:false,schemaVersion:1});console.log('Akun internal berhasil dibuat.');}catch(error){console.error(error.code===11000?'Email sudah terdaftar.':'Gagal membuat akun. Periksa koneksi database.');process.exitCode=1;}finally{await client.close();}

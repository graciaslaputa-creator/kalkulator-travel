import { NextResponse } from 'next/server';
export function json(data,status=200){return NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});}
export function sameOrigin(request){const origin=request.headers.get('origin');const expected=process.env.APP_URL?new URL(process.env.APP_URL).origin:new URL(request.url).origin;return origin===expected;}
export async function readJSON(request){const text=await request.text();if(Buffer.byteLength(text)>250000)throw new Error('BODY_TOO_LARGE');return JSON.parse(text);}
export function failure(error){if(error?.message==='BODY_TOO_LARGE')return json({error:'Data terlalu besar.'},413);if(error instanceof SyntaxError)return json({error:'Format data tidak valid.'},400);return json({error:'Layanan penyimpanan belum tersedia. Periksa koneksi database.'},503);}

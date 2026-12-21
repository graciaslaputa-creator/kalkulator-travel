// Only fixed categories/messages may leave the server. Driver errors can contain
// connection strings, credentials, hostnames, and document contents.
const messages={
 DB_CONFIG:'Konfigurasi database belum lengkap. Periksa pengaturan server.',
 DB_URI:'Format koneksi database tidak valid. Periksa MONGODB_URI di Vercel.',
 DB_AUTH:'Username atau password koneksi MongoDB ditolak. Periksa kredensial database di MONGODB_URI.',
 DB_PERMISSION:'User database tidak memiliki izin yang diperlukan. Periksa akses read/write ke database aplikasi.',
 DB_DNS:'Alamat server MongoDB tidak dapat ditemukan. Periksa hostname di MONGODB_URI dan status cluster.',
 DB_NETWORK:'Server belum dapat terhubung ke MongoDB. Periksa status cluster dan izin jaringan Atlas.',
 STORAGE_ERROR:'Layanan penyimpanan belum tersedia. Gunakan kode referensi ini untuk memeriksa log server.'
};
export function storageError(error){
 const pending=[error],seen=new Set(),found=new Set();
 for(let i=0;i<pending.length&&i<30;i++){
  const current=pending[i];if(!current||typeof current!=='object'||seen.has(current))continue;seen.add(current);
  if(current.message==='DATABASE_NOT_CONFIGURED')found.add('DB_CONFIG');
  if(current.name==='MongoParseError')found.add('DB_URI');
  if(current.code===18||current.code===8000&&/auth/i.test(current.message??''))found.add('DB_AUTH');
  if(current.code===13)found.add('DB_PERMISSION');
  if(['ENOTFOUND','EAI_AGAIN'].includes(current.code))found.add('DB_DNS');
  if(['MongoServerSelectionError','MongoNetworkError','MongoNetworkTimeoutError','MongoOperationTimeoutError'].includes(current.name)||['ECONNREFUSED','ETIMEDOUT','ECONNRESET'].includes(current.code))found.add('DB_NETWORK');
  pending.push(current.cause,current.reason,current.error);
  if(current.servers instanceof Map)for(const server of current.servers.values()){if(pending.length>=30)break;pending.push(server);}
 }
 const code=['DB_CONFIG','DB_URI','DB_AUTH','DB_PERMISSION','DB_DNS','DB_NETWORK'].find(key=>found.has(key))||'STORAGE_ERROR';
 return {code,message:messages[code]};
}

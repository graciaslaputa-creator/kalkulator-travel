import { MongoClient } from 'mongodb';
let cached=globalThis.__travelMongo;
export function isConfigured(){return Boolean(process.env.MONGODB_URI&&process.env.AUTH_SECRET?.length>=32);}
export async function database(){
 if(!process.env.MONGODB_URI)throw new Error('DATABASE_NOT_CONFIGURED');
 if(!cached){const client=new MongoClient(process.env.MONGODB_URI,{maxPoolSize:5,serverSelectionTimeoutMS:8000});cached=client.connect().catch(error=>{cached=null;globalThis.__travelMongo=null;throw error;});globalThis.__travelMongo=cached;}
 return (await cached).db(process.env.MONGODB_DB||'travel_dev');
}

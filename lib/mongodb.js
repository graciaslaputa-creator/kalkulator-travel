import { MongoClient } from 'mongodb';

export function isConfigured(){return Boolean(process.env.MONGODB_URI&&process.env.AUTH_SECRET?.length>=32);}
export async function database(){
 if(!process.env.MONGODB_URI)throw new Error('DATABASE_NOT_CONFIGURED');
 if(!globalThis.__travelMongo){const client=new MongoClient(process.env.MONGODB_URI,{maxPoolSize:5,serverSelectionTimeoutMS:8000});globalThis.__travelMongo=client.connect().catch(error=>{globalThis.__travelMongo=null;throw error;});}
 return (await globalThis.__travelMongo).db(process.env.MONGODB_DB||'travel_dev');
}

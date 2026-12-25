import { logActivity } from '../../../lib/activity.js';
import { ObjectId } from 'mongodb';
import { currentUser } from '../../../lib/auth.js';
import { database } from '../../../lib/mongodb.js';
import { failure, json, readJSON, sameOrigin } from '../../../lib/http.js';
import { pricingSchema } from '../../../lib/schema.js';

export async function PUT(request) {
  if (!sameOrigin(request)) return json({ error: 'Permintaan tidak diizinkan.' }, 403);
  const user = await currentUser();
  if (!user) return json({ error: 'Silakan login kembali.' }, 401);
  try {
    const parsed = pricingSchema.safeParse(await readJSON(request));
    if (!parsed.success) return json({ error: 'Periksa pengaturan harga.' }, 400);
    const db = await database();
    const result = await db.collection('users').updateOne(
      { _id: new ObjectId(user.id), disabled: { $ne: true } },
      { $set: { pricingDefaults: parsed.data } },
    );
    if (!result.matchedCount) return json({ error: 'Silakan login kembali.' }, 401);
    await logActivity(db,user,'Mengatur harga');
    return json({ pricingDefaults: parsed.data });
  } catch (error) {
    return failure(error);
  }
}

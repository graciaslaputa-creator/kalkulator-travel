import { currentUser } from '../../../../lib/auth.js';
import { database } from '../../../../lib/mongodb.js';
import { json, sameOrigin, failure, readJSON } from '../../../../lib/http.js';
import { idleMs } from '../../../../lib/session.js';

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Permintaan tidak diizinkan.' }, 403);
  const user = await currentUser();
  if (!user) return json({ error: 'Silakan login kembali.' }, 401);
  try {
    const age = (await readJSON(request))?.age;
    if (!Number.isInteger(age) || age < 0 || age >= idleMs) return json({ error: 'Waktu tidak valid.' }, 400);
    const db = await database();
    const now = new Date();
    const session = await db.collection('sessions').findOneAndUpdate(
      { _id: user.sessionId, idleAt: { $gt: now }, expiresAt: { $gt: now } },
      { $max: { idleAt: new Date(now.getTime() + idleMs - age) } },
      { returnDocument: 'after' },
    );
    if (!session) return json({ error: 'Silakan login kembali.' }, 401);
    return json({ idleAt: session.idleAt.getTime(), serverTime: Date.now() });
  } catch (error) {
    return failure(error);
  }
}

export async function GET() {
  const user = await currentUser();
  if (!user) return json({ error: 'Silakan login kembali.' }, 401);
  return json({ idleAt: user.idleAt.getTime(), serverTime: Date.now() });
}

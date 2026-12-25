import { ObjectId } from 'mongodb';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { currentUser, isAdmin } from '../../../lib/auth.js';
import { database } from '../../../lib/mongodb.js';
import { failure, json, readJSON, sameOrigin } from '../../../lib/http.js';
import { logActivity } from '../../../lib/activity.js';

const password = z.string().min(12).max(72).refine(value => Buffer.byteLength(value) <= 72);
const id = z.string().regex(/^[a-f\d]{24}$/i);
const command = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create'), name: z.string().trim().min(1).max(100),
    email: z.email().max(254).toLowerCase(), password }),
  z.object({ action: z.literal('reset'), id, password }),
  z.object({ action: z.literal('status'), id, disabled: z.boolean() }),
]);

function denied(user) {
  return user ? json({ error: 'Hanya untuk Admin.' }, 403) : json({ error: 'Silakan login kembali.' }, 401);
}

export async function GET(request) {
  const user = await currentUser();
  if (!user?.admin) return denied(user);
  try {
    const db = await database();
    const params = new URL(request.url).searchParams;
    const draftId = params.get('draft');
    if (draftId) {
      if (!id.safeParse(draftId).success) return json({ error: 'ID tidak valid.' }, 400);
      const draft = await db.collection('drafts').findOne({ _id: new ObjectId(draftId) }, { projection: { data: 1 } });
      if (!draft) return json({ error: 'Draft tidak ditemukan.' }, 404);
      await logActivity(db, user, 'Melihat draft tim', draftId);
      return json({ data: draft.data });
    }
    const page = Number(params.get('page') ?? 0);
    if (!Number.isSafeInteger(page) || page < 0 || page > 100000) return json({ error: 'Halaman tidak valid.' }, 400);
    const [users, drafts, activity] = await Promise.all([
      db.collection('users').find({}, { projection: { name: 1, email: 1, disabled: 1 } }).sort({ name: 1 }).toArray(),
      db.collection('drafts').find({}, { projection: { ownerId: 1, 'data.title': 1, 'data.client': 1, updatedAt: 1 } })
        .sort({ updatedAt: -1, _id: -1 }).skip(page * 25).limit(26).toArray(),
      db.collection('activity').find().sort({ _id: -1 }).limit(100).toArray(),
    ]);
    return json({ users, drafts: drafts.slice(0, 25), more: drafts.length > 25, activity });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Permintaan tidak diizinkan.' }, 403);
  const user = await currentUser();
  if (!user?.admin) return denied(user);
  try {
    const parsed = command.safeParse(await readJSON(request));
    if (!parsed.success) return json({ error: 'Periksa data akun. Kata sandi minimal 12 karakter dan maksimal 72 byte.' }, 400);
    const input = parsed.data;
    const db = await database();
    const users = db.collection('users');
    if (input.action === 'create') {
      if (isAdmin(input.email)) return json({ error: 'Email Admin tidak dapat digunakan.' }, 409);
      await users.createIndex({ email: 1 }, { unique: true });
      await users.insertOne({ name: input.name, email: input.email, passwordHash: await hash(input.password, 12),
        createdAt: new Date(), disabled: false, schemaVersion: 1 });
      await logActivity(db, user, 'Menambah Staff', input.email);
      return json({ ok: true }, 201);
    }
    if (input.id.toLowerCase() === user.id) return json({ error: 'Pilih akun Staff.' }, 403);
    const reset = input.action === 'reset';
    const changes = reset ? { passwordHash: await hash(input.password, 12) } : { disabled: input.disabled };
    // Invalidate old sessions even if a concurrent login finishes after this change.
    const account = await users.findOneAndUpdate(
      { _id: new ObjectId(input.id), email: { $ne: user.email } },
      { $set: changes, $inc: { revision: 1 } },
      { projection: { email: 1 } },
    );
    if (!account) return json({ error: 'Akun tidak ditemukan.' }, 404);
    await logActivity(db, user, reset ? 'Reset kata sandi' : input.disabled ? 'Menonaktifkan' : 'Mengaktifkan', account.email);
    return json({ ok: true });
  } catch (error) {
    if (error?.code === 11000) return json({ error: 'Email sudah terdaftar.' }, 409);
    return failure(error);
  }
}

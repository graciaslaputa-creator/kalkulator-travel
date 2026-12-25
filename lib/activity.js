// Logging failures must not make a successful save look like a failed one.
export async function logActivity(db, user, action, target = '') {
  try {
    await db.collection('activity').insertOne({
      actor: user.email, action, target, at: new Date(),
    });
  } catch {
    console.error('[travel-activity] Gagal menyimpan riwayat.');
  }
}

import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../../../../_lib/supabase';

export const onRequestPost = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  const courseId = String(params.id || '');
  const lessonsRes = await sbFetch(env, `Lesson?courseId=eq.${encodeURIComponent(courseId)}&select=id`);
  const lessons = ((await lessonsRes.json().catch(() => [])) as any[]) || [];
  const totalLessons = lessons.length || 1;
  const increment = Math.min(100, Math.round(100 / totalLessons));

  const enrRes = await sbFetch(
    env,
    `Enrollment?userId=eq.${encodeURIComponent(authUser.id)}&courseId=eq.${encodeURIComponent(courseId)}&select=*&limit=1`
  );
  const existing = (await enrRes.json().catch(() => [])) as any[];
  const now = new Date().toISOString();

  if (!existing?.length) {
    const progressPercent = Math.min(100, Math.max(increment, 35));
    const isCompleted = progressPercent >= 100;
    const createRes = await sbFetch(env, 'Enrollment', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        id: genId('enr'),
        userId: authUser.id,
        courseId,
        progressPercent,
        status: isCompleted ? 'COMPLETED' : 'IN_PROGRESS',
        completedAt: isCompleted ? now : null,
        createdAt: now,
        updatedAt: now,
      }),
    });
    const rows = (await createRes.json().catch(() => [])) as any[];
    return jsonRes({ success: true, enrollment: rows[0] });
  }

  const current = existing[0];
  const newProgress = Math.min(100, Math.max((Number(current.progressPercent) || 0) + increment, 35));
  const isCompleted = newProgress >= 100;
  const patchRes = await sbFetch(env, `Enrollment?id=eq.${encodeURIComponent(current.id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      progressPercent: newProgress,
      status: isCompleted ? 'COMPLETED' : 'IN_PROGRESS',
      completedAt: isCompleted ? now : null,
      updatedAt: now,
    }),
  });
  const updated = (await patchRes.json().catch(() => [])) as any[];
  return jsonRes({ success: true, enrollment: updated[0] || { ...current, progressPercent: newProgress } });
};

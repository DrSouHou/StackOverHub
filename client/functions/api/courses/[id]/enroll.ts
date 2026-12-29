import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../../_lib/supabase';

export const onRequestPost = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Please sign in to enroll.' }, 401);

  const courseId = String(params.id || '');
  const existingRes = await sbFetch(
    env,
    `Enrollment?userId=eq.${encodeURIComponent(authUser.id)}&courseId=eq.${encodeURIComponent(courseId)}&select=*&limit=1`
  );
  const existing = (await existingRes.json().catch(() => [])) as any[];
  if (existing?.length) {
    return jsonRes({ message: 'Already enrolled', enrollment: existing[0] });
  }

  const now = new Date().toISOString();
  const id = genId('enr');
  const createRes = await sbFetch(env, 'Enrollment', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      id,
      userId: authUser.id,
      courseId,
      progressPercent: 0,
      status: 'ENROLLED',
      createdAt: now,
      updatedAt: now,
    }),
  });
  if (!createRes.ok) {
    const txt = await createRes.text();
    return jsonRes({ error: `Enrollment failed: ${txt.slice(0, 180)}` }, 500);
  }
  const rows = (await createRes.json().catch(() => [])) as any[];
  return jsonRes(rows[0] || { id, userId: authUser.id, courseId, progressPercent: 0, status: 'ENROLLED' }, 201);
};

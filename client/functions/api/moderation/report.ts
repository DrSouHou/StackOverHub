import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../_lib/supabase';

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Please sign in to report content.' }, 401);

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const now = new Date().toISOString();
  const id = genId('rep');
  const res = await sbFetch(env, 'Report', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      id,
      reporterId: authUser.id,
      targetType: String(body.targetType || 'POST'),
      targetId: String(body.targetId || ''),
      reason: String(body.reason || 'OFF_TOPIC'),
      details: body.details || '',
      status: 'PENDING',
      createdAt: now,
    }),
  });
  if (!res.ok) return jsonRes({ error: 'Failed to submit report.' }, 500);
  const rows = (await res.json()) as any[];
  return jsonRes(rows[0] || { id, status: 'PENDING' }, 201);
};

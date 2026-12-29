import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../../../_lib/supabase';

export const onRequestPatch = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string; taskId: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const patch: Record<string, any> = { updatedAt: new Date().toISOString() };
  for (const key of ['title', 'description', 'status', 'priority', 'position', 'deadline']) {
    if (body[key] !== undefined) patch[key] = body[key];
  }

  const res = await sbFetch(env, `Task?id=eq.${encodeURIComponent(params.taskId)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) return jsonRes({ error: 'Failed to update task.' }, 500);
  const rows = (await res.json()) as any[];
  return jsonRes(rows[0] || patch);
};

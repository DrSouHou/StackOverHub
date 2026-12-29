import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../../_lib/supabase';

export const onRequestPost = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  const projectId = String(params.id || '');
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const title = String(body.title || '').trim();
  if (title.length < 2) return jsonRes({ error: 'Task title required.' }, 400);

  const countRes = await sbFetch(env, `Task?projectId=eq.${encodeURIComponent(projectId)}&select=id`);
  const count = ((await countRes.json().catch(() => [])) as any[]).length;
  const now = new Date().toISOString();
  const id = genId('tsk');

  const res = await sbFetch(env, 'Task', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      id,
      projectId,
      title,
      description: body.description || '',
      status: body.status || 'TODO',
      priority: body.priority || 'MEDIUM',
      deadline: body.deadline || null,
      position: count,
      creatorId: authUser.id,
      createdAt: now,
      updatedAt: now,
    }),
  });
  if (!res.ok) return jsonRes({ error: 'Failed to create task.' }, 500);
  const rows = (await res.json()) as any[];
  return jsonRes(rows[0] || { id, projectId, title, status: body.status || 'TODO', priority: body.priority || 'MEDIUM' }, 201);
};

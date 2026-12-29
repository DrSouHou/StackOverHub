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
  const tasks = Array.isArray(body.tasks) ? body.tasks : [];
  const now = new Date().toISOString();

  const created: any[] = [];
  for (let i = 0; i < tasks.length; i++) {
    const t = tasks[i];
    const row = {
      id: genId('tsk'),
      projectId,
      title: String(t.title || 'New Task').slice(0, 120),
      description: String(t.description || ''),
      status: 'TODO',
      priority: String(t.priority || 'MEDIUM').toUpperCase(),
      position: i,
      creatorId: authUser.id,
      createdAt: now,
      updatedAt: now,
    };
    const r = await sbFetch(env, 'Task', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(row),
    });
    if (r.ok) created.push(row);
  }

  return jsonRes({ success: true, count: created.length, tasks: created }, 201);
};

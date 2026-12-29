import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { env } = context;
  const res = await sbFetch(
    env,
    'Project?select=*,owner:User(id,username,fullName,avatarUrl),members:ProjectMember(*,user:User(id,username,fullName,avatarUrl)),tasks:Task(id,status,priority)&order=updatedAt.desc'
  );
  if (!res.ok) return jsonRes({ error: 'Failed to retrieve projects.' }, 500);
  const rows = (await res.json()) as any[];

  const formatted = rows.map((p) => {
    const tasks = Array.isArray(p.tasks) ? p.tasks : [];
    const members = Array.isArray(p.members) ? p.members : [];
    const total = tasks.length;
    const completed = tasks.filter((t: any) => t.status === 'DONE').length;
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      objectives: p.objectives,
      repoUrl: p.repoUrl,
      demoUrl: p.demoUrl,
      status: p.status,
      isPublic: Boolean(p.isPublic),
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      owner: p.owner,
      memberCount: members.length,
      members,
      taskStats: {
        total,
        completed,
        progressPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
      },
    };
  });

  return jsonRes(formatted);
};

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Please sign in to create a project.' }, 401);

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const objectives = String(body.objectives || '').trim();
  if (title.length < 3 || description.length < 5) {
    return jsonRes({ error: 'Title and description are required.' }, 400);
  }

  const id = genId('prj');
  const slug =
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) +
    '-' +
    Math.random().toString(36).slice(2, 6);
  const now = new Date().toISOString();

  const res = await sbFetch(env, 'Project', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      id,
      title,
      slug,
      description,
      objectives: objectives || description,
      repoUrl: body.repoUrl || null,
      demoUrl: body.demoUrl || null,
      status: 'PLANNING',
      isPublic: body.isPublic !== undefined ? Boolean(body.isPublic) : true,
      ownerId: authUser.id,
      createdAt: now,
      updatedAt: now,
    }),
  });
  if (!res.ok) {
    const txt = await res.text();
    return jsonRes({ error: `Failed to create project: ${txt.slice(0, 180)}` }, 500);
  }

  await sbFetch(env, 'ProjectMember', {
    method: 'POST',
    body: JSON.stringify({
      id: genId('pm'),
      projectId: id,
      userId: authUser.id,
      role: 'LEAD',
      joinedAt: now,
    }),
  });

  const rows = (await res.json()) as any[];
  return jsonRes(rows[0] || { id, title, slug, description, objectives }, 201);
};

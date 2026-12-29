import { SupabaseEnv, sbFetch, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { env, params } = context;
  const projectId = String(params.id || '');

  const [projRes, tasksRes] = await Promise.all([
    sbFetch(
      env,
      `Project?id=eq.${encodeURIComponent(projectId)}&select=*,owner:User(id,username,fullName,headline,avatarUrl),members:ProjectMember(*,user:User(id,username,fullName,headline,avatarUrl,role:Role(name)))&limit=1`
    ),
    sbFetch(
      env,
      `Task?projectId=eq.${encodeURIComponent(projectId)}&select=*&order=position.asc,createdAt.asc`
    ),
  ]);

  if (!projRes.ok) {
    const errTxt = await projRes.text().catch(() => '');
    return jsonRes({ error: `Failed to retrieve project details: ${errTxt.slice(0, 140)}` }, 500);
  }

  const rows = (await projRes.json().catch(() => [])) as any[];
  if (!rows?.length) return jsonRes({ error: 'Project not found.' }, 404);

  const p = rows[0];
  const rawTasks = tasksRes.ok ? (((await tasksRes.json().catch(() => [])) as any[]) || []) : [];

  // Safely resolve assignee/creator user info without fragile FK constraint hints
  const userIds = Array.from(
    new Set(
      rawTasks
        .flatMap((t) => [t.assigneeId, t.creatorId])
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    )
  );
  const userMap = new Map<string, any>();
  if (userIds.length > 0) {
    const inList = userIds.map((id) => `"${id}"`).join(',');
    const uRes = await sbFetch(env, `User?id=in.(${encodeURIComponent(inList)})&select=id,username,fullName,avatarUrl`);
    if (uRes.ok) {
      const users = (await uRes.json().catch(() => [])) as any[];
      users.forEach((u) => userMap.set(u.id, u));
    }
  }

  const tasks = rawTasks.map((t) => ({
    ...t,
    assignee: t.assigneeId ? userMap.get(t.assigneeId) || null : null,
    creator: t.creatorId ? userMap.get(t.creatorId) || null : null,
  }));

  return jsonRes({ ...p, tasks });
};

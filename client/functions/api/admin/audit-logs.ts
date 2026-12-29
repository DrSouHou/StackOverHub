import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser || String(authUser.role).toUpperCase() !== 'ADMIN') {
    return jsonRes({ error: 'Admin access required.' }, 403);
  }

  const [certsRes, reportsRes, usersRes, postsRes] = await Promise.all([
    sbFetch(env, 'Certificate?select=id,certificateNumber,issueDate,user:User(fullName),skill:Skill(name)&order=issueDate.desc&limit=5'),
    sbFetch(env, 'Report?select=id,reason,status,createdAt,reporter:User!Report_reporterId_fkey(fullName)&order=createdAt.desc&limit=5'),
    sbFetch(env, 'User?select=id,fullName,email,createdAt,role:Role(name)&order=createdAt.desc&limit=5'),
    sbFetch(env, 'Post?select=id,title,type,createdAt,author:User(fullName)&order=createdAt.desc&limit=5'),
  ]);

  const logs: any[] = [];
  for (const c of ((await certsRes.json().catch(() => [])) as any[])) {
    logs.push({
      id: `cert-${c.id}`,
      action: 'CERTIFICATE_ISSUED',
      actor: c.user?.fullName || 'System',
      target: `${c.skill?.name || 'Skill'} (${c.certificateNumber})`,
      timestamp: c.issueDate,
    });
  }
  for (const r of ((await reportsRes.json().catch(() => [])) as any[])) {
    logs.push({
      id: `rep-${r.id}`,
      action: `REPORT_${r.status}`,
      actor: r.reporter?.fullName || 'Member',
      target: r.reason,
      timestamp: r.createdAt,
    });
  }
  for (const u of ((await usersRes.json().catch(() => [])) as any[])) {
    logs.push({
      id: `usr-${u.id}`,
      action: 'USER_REGISTERED',
      actor: u.fullName,
      target: `${u.email} (${u.role?.name || 'LEARNER'})`,
      timestamp: u.createdAt,
    });
  }
  for (const p of ((await postsRes.json().catch(() => [])) as any[])) {
    logs.push({
      id: `post-${p.id}`,
      action: `POST_${p.type}`,
      actor: p.author?.fullName || 'Member',
      target: p.title,
      timestamp: p.createdAt,
    });
  }

  logs.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());
  return jsonRes(logs.slice(0, 20));
};

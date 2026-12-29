import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  const role = String(authUser?.role || '').toUpperCase();
  if (!authUser || (role !== 'MODERATOR' && role !== 'ADMIN')) {
    return jsonRes({ error: 'Moderator or Admin access required.' }, 403);
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const reportId = String(body.reportId || '');
  const action = String(body.action || 'DISMISS').toUpperCase();
  const newStatus = action === 'DISMISS' ? 'DISMISSED' : 'RESOLVED';

  const res = await sbFetch(env, `Report?id=eq.${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      status: newStatus,
      actionTaken: action,
      resolvedById: authUser.id,
      resolvedAt: new Date().toISOString(),
    }),
  });
  if (!res.ok) return jsonRes({ error: 'Failed to update report.' }, 500);
  const rows = (await res.json()) as any[];
  return jsonRes({ success: true, report: rows[0] });
};

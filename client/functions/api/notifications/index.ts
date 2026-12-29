import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ notifications: [], unreadCount: 0 });

  const res = await sbFetch(
    env,
    `Notification?userId=eq.${encodeURIComponent(authUser.id)}&order=createdAt.desc&limit=20`
  );
  if (!res.ok) return jsonRes({ notifications: [], unreadCount: 0 });
  const rows = (await res.json()) as any[];
  const unreadCount = rows.filter((n) => !n.isRead).length;
  return jsonRes({ notifications: rows, unreadCount });
};

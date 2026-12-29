import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../../../_lib/supabase';

export const onRequestDelete = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string; commentId: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  const postId = String(params.id || '');
  const commentId = String(params.commentId || '');

  const existingRes = await sbFetch(
    env,
    `Comment?id=eq.${encodeURIComponent(commentId)}&select=id,authorId,postId&limit=1`
  );
  const existing = (await existingRes.json()) as any[];
  if (!existing?.length || existing[0].postId !== postId) {
    return jsonRes({ error: 'Comment not found.' }, 404);
  }

  const role = String(authUser.role || '').toUpperCase();
  const canDelete = role === 'ADMIN' || role === 'MODERATOR' || existing[0].authorId === authUser.id;
  if (!canDelete) return jsonRes({ error: 'Not authorized to delete this comment.' }, 403);

  // Collect comment and all nested descendant replies
  const allRes = await sbFetch(env, `Comment?postId=eq.${encodeURIComponent(postId)}&select=id,parentId`);
  const all = ((await allRes.json().catch(() => [])) as any[]) || [];
  const toDelete = new Set<string>([commentId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of all) {
      if (c.parentId && toDelete.has(c.parentId) && !toDelete.has(c.id)) {
        toDelete.add(c.id);
        changed = true;
      }
    }
  }

  const ids = Array.from(toDelete);
  for (const id of ids) {
    await sbFetch(env, `Vote?commentId=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
  }
  // Delete deepest children first to satisfy FK constraints
  for (const id of ids.reverse()) {
    await sbFetch(env, `Comment?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  return jsonRes({ success: true, deletedCount: ids.length });
};

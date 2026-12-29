import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const postId = String(params.id || '');
  const authUser = await getRequestUser(request, env);

  const res = await sbFetch(
    env,
    `Post?id=eq.${encodeURIComponent(postId)}&select=*,author:User(id,username,fullName,avatarUrl,reputation,headline,role:Role(name)),votes:Vote(value,userId),comments:Comment(id,content,isAcceptedSolution,createdAt,parentId,authorId,author:User(id,username,fullName,avatarUrl,reputation,role:Role(name)),votes:Vote(value,userId))&limit=1`
  );
  if (!res.ok) return jsonRes({ error: 'Failed to retrieve post details.' }, 500);
  const rows = (await res.json()) as any[];
  if (!rows?.length) return jsonRes({ error: 'Post not found.' }, 404);

  const post = rows[0];
  const votes = Array.isArray(post.votes) ? post.votes : [];
  const allComments = Array.isArray(post.comments) ? post.comments : [];

  // Fire-and-forget view increment
  sbFetch(env, `Post?id=eq.${encodeURIComponent(postId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ views: (post.views ?? 0) + 1 }),
  }).catch(() => {});

  // Build arbitrarily deep Reddit-style comment tree
  const byId = new Map<string, any>();
  const sorted = [...allComments].sort((a, b) => {
    const accDiff = Number(Boolean(b.isAcceptedSolution)) - Number(Boolean(a.isAcceptedSolution));
    if (accDiff !== 0) return accDiff;
    return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
  });

  for (const c of sorted) {
    const cVotes = Array.isArray(c.votes) ? c.votes : [];
    byId.set(c.id, {
      id: c.id,
      content: c.content,
      isAcceptedSolution: Boolean(c.isAcceptedSolution),
      createdAt: c.createdAt,
      parentId: c.parentId || null,
      author: c.author || { id: c.authorId, username: 'member', fullName: 'Member', reputation: 0 },
      voteScore: cVotes.reduce((acc: number, v: any) => acc + (Number(v.value) || 0), 0),
      userVote: authUser ? (cVotes.find((v: any) => v.userId === authUser.id)?.value || 0) : 0,
      replies: [],
    });
  }

  const topLevel: any[] = [];
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId).replies.push(node);
    } else {
      topLevel.push(node);
    }
  }

  return jsonRes({
    id: post.id,
    title: post.title,
    slug: post.slug,
    content: post.content,
    type: post.type,
    status: post.status,
    category: post.category,
    tags: post.tags ? String(post.tags).split(',').map((t: string) => t.trim()).filter(Boolean) : [],
    views: (post.views ?? 0) + 1,
    isPinned: Boolean(post.isPinned),
    createdAt: post.createdAt,
    author: post.author || { id: post.authorId, username: 'member', fullName: 'Member', reputation: 0 },
    voteScore: votes.reduce((acc: number, v: any) => acc + (Number(v.value) || 0), 0),
    userVote: authUser ? (votes.find((v: any) => v.userId === authUser.id)?.value || 0) : 0,
    commentCount: allComments.length,
    hasAcceptedSolution: allComments.some((c: any) => Boolean(c.isAcceptedSolution)),
    comments: topLevel,
  });
};

export const onRequestDelete = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  const postId = String(params.id || '');
  const existingRes = await sbFetch(env, `Post?id=eq.${encodeURIComponent(postId)}&select=id,authorId&limit=1`);
  const existing = (await existingRes.json()) as any[];
  if (!existing?.length) return jsonRes({ error: 'Discussion not found.' }, 404);

  const role = String(authUser.role || '').toUpperCase();
  const canDelete = role === 'ADMIN' || role === 'MODERATOR' || existing[0].authorId === authUser.id;
  if (!canDelete) return jsonRes({ error: 'Not authorized to delete this discussion.' }, 403);

  // Clean up votes and comments before deleting post
  await sbFetch(env, `Vote?postId=eq.${encodeURIComponent(postId)}`, { method: 'DELETE' });
  const cmtRes = await sbFetch(env, `Comment?postId=eq.${encodeURIComponent(postId)}&select=id`);
  const cmts = ((await cmtRes.json().catch(() => [])) as any[]) || [];
  for (const c of cmts) {
    await sbFetch(env, `Vote?commentId=eq.${encodeURIComponent(c.id)}`, { method: 'DELETE' });
  }
  await sbFetch(env, `Comment?postId=eq.${encodeURIComponent(postId)}`, { method: 'DELETE' });
  const delRes = await sbFetch(env, `Post?id=eq.${encodeURIComponent(postId)}`, { method: 'DELETE' });
  if (!delRes.ok) return jsonRes({ error: 'Failed to delete discussion.' }, 500);

  return jsonRes({ success: true });
};

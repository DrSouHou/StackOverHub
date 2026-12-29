import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../_lib/supabase';

function formatPostListItem(post: any, currentUserId?: string) {
  const votes = Array.isArray(post.votes) ? post.votes : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    content: post.content,
    type: post.type,
    status: post.status,
    category: post.category,
    tags: post.tags ? String(post.tags).split(',').map((t: string) => t.trim()).filter(Boolean) : [],
    views: post.views ?? 0,
    isPinned: Boolean(post.isPinned),
    createdAt: post.createdAt,
    author: post.author || { id: post.authorId, username: 'learner', fullName: 'Learner', reputation: 0 },
    voteScore: votes.reduce((acc: number, v: any) => acc + (Number(v.value) || 0), 0),
    userVote: currentUserId ? (votes.find((v: any) => v.userId === currentUserId)?.value || 0) : 0,
    commentCount: comments.length,
    hasAcceptedSolution: comments.some((c: any) => Boolean(c.isAcceptedSolution)),
  };
}

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const authUser = await getRequestUser(request, env);

  const category = url.searchParams.get('category');
  const type = url.searchParams.get('type');
  const search = (url.searchParams.get('search') || '').trim().toLowerCase();
  const tag = (url.searchParams.get('tag') || '').trim().toLowerCase();

  const params: string[] = [
    'select=*,author:User(id,username,fullName,avatarUrl,reputation,role:Role(name)),comments:Comment(id,isAcceptedSolution),votes:Vote(value,userId)',
    'order=isPinned.desc,createdAt.desc',
  ];
  if (category && category !== 'ALL') params.push(`category=eq.${encodeURIComponent(category)}`);
  if (type && type !== 'ALL') params.push(`type=eq.${encodeURIComponent(type)}`);

  const res = await sbFetch(env, `Post?${params.join('&')}`);
  if (!res.ok) return jsonRes({ error: 'Failed to retrieve posts.' }, 500);
  let rows = (await res.json()) as any[];

  if (tag) rows = rows.filter((p) => String(p.tags || '').toLowerCase().includes(tag));
  if (search) {
    rows = rows.filter((p) => `${p.title || ''} ${p.content || ''} ${p.tags || ''}`.toLowerCase().includes(search));
  }

  return jsonRes(rows.map((p) => formatPostListItem(p, authUser?.id)));
};

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Please sign in to create a discussion.' }, 401);

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();
  const category = String(body.category || 'Web Dev').trim();
  const tags = Array.isArray(body.tags) ? body.tags.join(',') : String(body.tags || '').trim();
  const type = ['QUESTION', 'SOLUTION', 'DISCUSSION'].includes(body.type) ? body.type : 'DISCUSSION';

  if (title.length < 3) return jsonRes({ error: 'Title must be at least 3 characters.' }, 400);
  if (content.length < 5) return jsonRes({ error: 'Content must be at least 5 characters.' }, 400);

  const slug =
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80) + '-' + Math.random().toString(36).slice(2, 6);
  const id = genId('post');
  const now = new Date().toISOString();

  const insertRes = await sbFetch(env, 'Post', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      id,
      title,
      slug,
      content,
      category,
      tags,
      type,
      status: 'OPEN',
      views: 0,
      isPinned: false,
      authorId: authUser.id,
      createdAt: now,
      updatedAt: now,
    }),
  });

  if (!insertRes.ok) {
    const errTxt = await insertRes.text();
    return jsonRes({ error: `Failed to create discussion: ${errTxt.slice(0, 200)}` }, 500);
  }

  const createdRows = (await insertRes.json()) as any[];
  const created = createdRows[0] || { id, title, slug, content, category, tags, type, createdAt: now };

  return jsonRes(
    {
      ...created,
      tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      voteScore: 0,
      userVote: 0,
      commentCount: 0,
      hasAcceptedSolution: false,
      author: {
        id: authUser.id,
        username: authUser.username,
        fullName: authUser.fullName,
        reputation: 0,
        role: { name: authUser.role },
      },
    },
    201
  );
};

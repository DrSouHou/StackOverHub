import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, signJwt, getSupabaseConfig } from '../../_lib/supabase';

export const onRequestPatch = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const patch: Record<string, any> = { updatedAt: new Date().toISOString() };
  if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
    patch.fullName = body.fullName.trim().slice(0, 80);
  }
  if (typeof body.username === 'string') {
    const cleanUsername = body.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (cleanUsername.length < 3) {
      return jsonRes({ error: 'Username must be at least 3 characters (letters, numbers, ., _, -).' }, 400);
    }
    if (cleanUsername !== authUser.username) {
      const dupRes = await sbFetch(
        env,
        `User?username=eq.${encodeURIComponent(cleanUsername)}&id=neq.${encodeURIComponent(authUser.id)}&select=id&limit=1`
      );
      const dup = (await dupRes.json().catch(() => [])) as any[];
      if (dup?.length) return jsonRes({ error: 'That username is already taken.' }, 409);
    }
    patch.username = cleanUsername;
  }
  if (body.headline !== undefined) patch.headline = String(body.headline || '').trim().slice(0, 120) || null;
  if (body.bio !== undefined) patch.bio = String(body.bio || '').trim().slice(0, 600) || null;
  if (body.githubUrl !== undefined) patch.githubUrl = String(body.githubUrl || '').trim().slice(0, 200) || null;
  if (body.linkedinUrl !== undefined) patch.linkedinUrl = String(body.linkedinUrl || '').trim().slice(0, 200) || null;
  if (body.avatarUrl !== undefined) patch.avatarUrl = String(body.avatarUrl || '').trim().slice(0, 300) || null;

  const updateRes = await sbFetch(
    env,
    `User?id=eq.${encodeURIComponent(authUser.id)}&select=id,email,username,fullName,avatarUrl,headline,bio,githubUrl,linkedinUrl,reputation,role:Role(name)`,
    {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(patch),
    }
  );
  if (!updateRes.ok) {
    const errTxt = await updateRes.text();
    return jsonRes({ error: `Failed to update profile: ${errTxt.slice(0, 160)}` }, 500);
  }

  const rows = (await updateRes.json()) as any[];
  const u = rows[0];
  const formatted = {
    id: u.id,
    email: u.email,
    username: u.username,
    fullName: u.fullName,
    role: u.role?.name || authUser.role,
    avatarUrl: u.avatarUrl || undefined,
    headline: u.headline || undefined,
    bio: u.bio || undefined,
    githubUrl: u.githubUrl || undefined,
    linkedinUrl: u.linkedinUrl || undefined,
    reputation: u.reputation ?? 0,
  };

  const { jwtSecret } = getSupabaseConfig(env);
  const token = await signJwt(
    {
      id: formatted.id,
      email: formatted.email,
      role: formatted.role,
      username: formatted.username,
      fullName: formatted.fullName,
    },
    jwtSecret
  );

  return jsonRes({ user: formatted, token });
};

export const onRequestDelete = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);

  const uid = encodeURIComponent(authUser.id);
  // Clean up dependent records before removing user
  await Promise.allSettled([
    sbFetch(env, `Notification?userId=eq.${uid}`, { method: 'DELETE' }),
    sbFetch(env, `Vote?userId=eq.${uid}`, { method: 'DELETE' }),
    sbFetch(env, `Enrollment?userId=eq.${uid}`, { method: 'DELETE' }),
    sbFetch(env, `UserSkill?userId=eq.${uid}`, { method: 'DELETE' }),
    sbFetch(env, `ProjectMember?userId=eq.${uid}`, { method: 'DELETE' }),
  ]);

  const delRes = await sbFetch(env, `User?id=eq.${uid}`, { method: 'DELETE' });
  if (!delRes.ok) {
    return jsonRes(
      { error: 'Unable to delete account automatically while you own posts or projects. Email support or remove owned items first.' },
      409
    );
  }
  return jsonRes({ success: true });
};

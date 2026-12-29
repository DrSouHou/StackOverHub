import { SupabaseEnv, sbFetch, signJwt, getSupabaseConfig, jsonRes, genId } from '../../../_lib/supabase';

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const { url, key, jwtSecret } = getSupabaseConfig(env);

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const accessToken = String(body.accessToken || '').trim();
  if (!accessToken) return jsonRes({ error: 'OAuth access token is required.' }, 400);

  // Verify token directly against Supabase Auth
  const authUserRes = await fetch(`${url}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: key,
    },
  });

  if (!authUserRes.ok) {
    return jsonRes({ error: 'Invalid or expired OAuth session. Please try signing in again.' }, 401);
  }

  const sbUser = (await authUserRes.json()) as any;
  const email = String(sbUser?.email || '').trim().toLowerCase();
  if (!email) {
    return jsonRes({ error: 'OAuth provider did not return an email address.' }, 400);
  }

  const meta = sbUser.user_metadata || {};
  const fullName = String(meta.full_name || meta.name || email.split('@')[0]).trim();
  const avatarUrl = meta.avatar_url || meta.picture || null;
  const baseUsername = String(
    meta.user_name || meta.preferred_username || email.split('@')[0] || 'member'
  )
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');

  // Check if user already exists in StackOverHub User table
  const existingRes = await sbFetch(
    env,
    `User?email=eq.${encodeURIComponent(email)}&select=id,email,username,fullName,avatarUrl,headline,bio,reputation,role:Role(name)&limit=1`
  );
  const existing = (await existingRes.json().catch(() => [])) as any[];

  let appUser: any;
  if (existing?.length) {
    const u = existing[0];
    appUser = {
      id: u.id,
      email: u.email,
      username: u.username,
      fullName: u.fullName,
      role: u.role?.name || 'LEARNER',
      avatarUrl: u.avatarUrl || avatarUrl || undefined,
      headline: u.headline || undefined,
      bio: u.bio || undefined,
      reputation: u.reputation ?? 0,
    };
  } else {
    const roleRes = await sbFetch(env, 'Role?name=eq.LEARNER&select=id,name&limit=1');
    const roles = (await roleRes.json().catch(() => [])) as any[];
    if (!roles?.length) return jsonRes({ error: 'LEARNER role missing.' }, 500);

    const id = genId('usr');
    const username = `${baseUsername}.${Math.random().toString(36).slice(2, 5)}`;
    const now = new Date().toISOString();

    const createRes = await sbFetch(env, 'User', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        id,
        email,
        username,
        fullName,
        avatarUrl,
        passwordHash: 'oauth-managed',
        roleId: roles[0].id,
        reputation: 10,
        createdAt: now,
        updatedAt: now,
      }),
    });

    if (!createRes.ok) {
      const errTxt = await createRes.text();
      return jsonRes({ error: `Failed to provision account: ${errTxt.slice(0, 180)}` }, 500);
    }

    appUser = {
      id,
      email,
      username,
      fullName,
      role: 'LEARNER',
      avatarUrl: avatarUrl || undefined,
      reputation: 10,
    };
  }

  const token = await signJwt(
    {
      id: appUser.id,
      email: appUser.email,
      role: appUser.role,
      username: appUser.username,
      fullName: appUser.fullName,
    },
    jwtSecret
  );

  return jsonRes({ token, user: appUser });
};

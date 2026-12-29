import { SupabaseEnv, sbFetch, signJwt, getSupabaseConfig, jsonRes } from '../../_lib/supabase';

const DEMO_EMAIL_BY_ROLE: Record<string, string> = {
  LEARNER: 'apprenant@stackoverhub.dev',
  INSTRUCTOR: 'formateur@stackoverhub.dev',
  MODERATOR: 'moderateur@stackoverhub.dev',
  ADMIN: 'admin@stackoverhub.dev',
};

function formatUser(u: any) {
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    fullName: u.fullName,
    role: u.role?.name || 'LEARNER',
    avatarUrl: u.avatarUrl || undefined,
    headline: u.headline || undefined,
    bio: u.bio || undefined,
    reputation: u.reputation ?? 0,
  };
}

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const { jwtSecret } = getSupabaseConfig(env);
  let body: any = {};
  try {
    body = await request.json();
  } catch {}
  const roleKey = String(body.role || 'LEARNER').toUpperCase();
  const targetEmail = DEMO_EMAIL_BY_ROLE[roleKey] || DEMO_EMAIL_BY_ROLE.LEARNER;

  let res = await sbFetch(
    env,
    `User?email=eq.${encodeURIComponent(targetEmail)}&select=id,email,username,fullName,avatarUrl,headline,bio,reputation,role:Role(name)&limit=1`
  );
  let rows = (await res.json()) as any[];
  if (!rows?.length) {
    res = await sbFetch(
      env,
      `User?select=id,email,username,fullName,avatarUrl,headline,bio,reputation,role:Role!inner(name)&role.name=eq.${encodeURIComponent(roleKey)}&limit=1`
    );
    rows = (await res.json()) as any[];
  }
  if (!rows?.length) {
    return jsonRes({ error: `Demo user for role ${roleKey} not found.` }, 404);
  }
  const user = formatUser(rows[0]);
  const token = await signJwt(
    { id: user.id, email: user.email, role: user.role, username: user.username, fullName: user.fullName },
    jwtSecret
  );
  return jsonRes({ token, user });
};

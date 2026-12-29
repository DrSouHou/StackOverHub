import { SupabaseEnv, getSupabaseConfig, jsonRes } from '../../../_lib/supabase';

export const onRequestGet = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { provider: string };
}) => {
  const { request, env, params } = context;
  const provider = String(params.provider || '').toLowerCase();
  if (provider !== 'google' && provider !== 'github') {
    return jsonRes({ error: 'Unsupported OAuth provider. Use google or github.' }, 400);
  }

  const { url } = getSupabaseConfig(env);
  const reqUrl = new URL(request.url);
  const redirectTo = `${reqUrl.origin}/login`;
  const extraParams = provider === 'google' ? '&prompt=select_account' : '';
  const authUrl = `${url}/auth/v1/authorize?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(redirectTo)}${extraParams}`;

  return Response.redirect(authUrl, 302);
};

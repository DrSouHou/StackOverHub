import { SupabaseEnv, sbFetch, jsonRes } from '../../../_lib/supabase';

export const onRequestGet = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { identifier: string };
}) => {
  const { env, params } = context;
  const id = decodeURIComponent(String(params.identifier || '')).trim();
  if (!id) return jsonRes({ verified: false, error: 'Identifier is required.' }, 400);

  const select =
    '*,user:User(id,username,fullName,avatarUrl,headline),skill:Skill(*),course:Course(id,title,domain,instructor:User(fullName))';

  const res = await sbFetch(
    env,
    `Certificate?or=(certificateNumber.eq.${encodeURIComponent(id)},verificationHash.eq.${encodeURIComponent(id)},id.eq.${encodeURIComponent(id)})&select=${select}&limit=1`
  );
  if (!res.ok) return jsonRes({ verified: false, error: 'Certificate verification failed.' }, 500);
  const rows = (await res.json()) as any[];
  if (!rows?.length) {
    return jsonRes({ verified: false, error: 'Certificate not found or unverified identifier.' }, 404);
  }

  const c = rows[0];
  return jsonRes({
    verified: c.status === 'VALID',
    certificate: {
      id: c.id,
      certificateNumber: c.certificateNumber,
      learnerName: c.user?.fullName || 'Learner',
      learnerUsername: c.user?.username || 'learner',
      skillName: c.skill?.name || 'Skill',
      skillDomain: c.skill?.domain || 'Engineering',
      skillDescription: c.skill?.description || '',
      courseTitle: c.course?.title || 'Comprehensive Skill Track',
      issueDate: c.issueDate,
      criteriaLevel: c.criteriaLevel,
      verificationHash: c.verificationHash,
      status: c.status,
      authority: 'StackOverHub Academic & Technical Certification Board',
    },
  });
};

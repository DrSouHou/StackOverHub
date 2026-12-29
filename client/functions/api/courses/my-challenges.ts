import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ pending: [], submitted: [], completed: [] });

  const [exRes, subRes] = await Promise.all([
    sbFetch(
      env,
      'Exercise?select=id,title,instructions,difficulty,type,validationCriteria,initialCode,courseId,course:Course(id,title,domain)&order=createdAt.asc'
    ),
    sbFetch(
      env,
      `Submission?userId=eq.${encodeURIComponent(authUser.id)}&select=id,exerciseId,status,score,feedback,createdAt&order=createdAt.desc`
    ),
  ]);

  const exercises = ((await exRes.json().catch(() => [])) as any[]) || [];
  const submissions = ((await subRes.json().catch(() => [])) as any[]) || [];

  // Map latest submission per exercise
  const latestByExercise = new Map<string, any>();
  for (const s of submissions) {
    if (!latestByExercise.has(s.exerciseId)) {
      latestByExercise.set(s.exerciseId, s);
    }
  }

  const pending: any[] = [];
  const submitted: any[] = [];
  const completed: any[] = [];

  for (const ex of exercises) {
    const sub = latestByExercise.get(ex.id) || null;
    const item = {
      ...ex,
      submission: sub,
    };
    if (!sub || sub.status === 'FAILED') {
      pending.push(item);
    } else if (sub.status === 'PASSED') {
      completed.push(item);
    } else {
      submitted.push(item);
    }
  }

  return jsonRes({ pending, submitted, completed });
};

import { SupabaseEnv, sbFetch, jsonRes } from '../../../_lib/supabase';

export const onRequestGet = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { username: string };
}) => {
  const { env, params } = context;
  const username = decodeURIComponent(String(params.username || ''));
  const userRes = await sbFetch(
    env,
    `User?username=eq.${encodeURIComponent(username)}&select=id,username,fullName,avatarUrl,headline,bio,githubUrl,reputation,createdAt,role:Role(name)&limit=1`
  );
  const users = (await userRes.json().catch(() => [])) as any[];
  if (!users?.length) return jsonRes({ error: 'Developer profile not found.' }, 404);
  const u = users[0];

  const [certsRes, projectsRes, postsRes, skillsRes, commentsRes, submissionsRes, enrollmentsRes] =
    await Promise.all([
      sbFetch(
        env,
        `Certificate?userId=eq.${encodeURIComponent(u.id)}&status=eq.VALID&select=id,certificateNumber,criteriaLevel,issueDate,verificationHash,skill:Skill(name,domain),course:Course(title)&order=issueDate.desc`
      ),
      sbFetch(
        env,
        `Project?ownerId=eq.${encodeURIComponent(u.id)}&isPublic=eq.true&select=id,title,slug,description,status,repoUrl,createdAt,updatedAt,tasks:Task(status)&order=updatedAt.desc&limit=20`
      ),
      sbFetch(
        env,
        `Post?authorId=eq.${encodeURIComponent(u.id)}&select=id,title,type,category,views,createdAt,votes:Vote(value),comments:Comment(id,isAcceptedSolution)&order=createdAt.desc&limit=50`
      ),
      sbFetch(
        env,
        `UserSkill?userId=eq.${encodeURIComponent(u.id)}&select=id,progress,status,skill:Skill(name,domain,level)`
      ),
      sbFetch(
        env,
        `Comment?authorId=eq.${encodeURIComponent(u.id)}&select=id,isAcceptedSolution,createdAt`
      ),
      sbFetch(
        env,
        `Submission?userId=eq.${encodeURIComponent(u.id)}&select=id,status,createdAt`
      ),
      sbFetch(
        env,
        `Enrollment?userId=eq.${encodeURIComponent(u.id)}&select=id,createdAt`
      ),
    ]);

  const rawCerts = ((await certsRes.json().catch(() => [])) as any[]) || [];
  const rawProjects = ((await projectsRes.json().catch(() => [])) as any[]) || [];
  const rawPosts = ((await postsRes.json().catch(() => [])) as any[]) || [];
  const rawSkills = ((await skillsRes.json().catch(() => [])) as any[]) || [];
  const rawComments = ((await commentsRes.json().catch(() => [])) as any[]) || [];
  const rawSubmissions = ((await submissionsRes.json().catch(() => [])) as any[]) || [];
  const rawEnrollments = ((await enrollmentsRes.json().catch(() => [])) as any[]) || [];

  const acceptedCount = rawComments.filter((c) => Boolean(c.isAcceptedSolution)).length;
  const passedCount = rawSubmissions.filter((s) => s.status === 'PASSED').length;

  // Build real date-keyed activity heatmap (YYYY-MM-DD -> count)
  const activityMap: Record<string, number> = {};
  let totalContributions = 0;
  const recordActivity = (iso?: string | null) => {
    if (!iso) return;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return;
    const key = d.toISOString().slice(0, 10);
    activityMap[key] = (activityMap[key] || 0) + 1;
    totalContributions += 1;
  };

  rawCerts.forEach((c) => recordActivity(c.issueDate));
  rawProjects.forEach((p) => recordActivity(p.createdAt || p.updatedAt));
  rawPosts.forEach((p) => recordActivity(p.createdAt));
  rawComments.forEach((c) => recordActivity(c.createdAt));
  rawSubmissions.forEach((s) => recordActivity(s.createdAt));
  rawEnrollments.forEach((e) => recordActivity(e.createdAt));

  const certificates = rawCerts.map((c) => ({
    id: c.id,
    certificateNumber: c.certificateNumber,
    criteriaLevel: c.criteriaLevel,
    issueDate: c.issueDate,
    verificationHash: c.verificationHash || '',
    skillName: c.skill?.name || 'Verified Skill',
    domain: c.skill?.domain || 'Engineering',
    courseTitle: c.course?.title || undefined,
  }));

  const projects = rawProjects.map((p) => {
    const tasks = Array.isArray(p.tasks) ? p.tasks : [];
    const done = tasks.filter((t: any) => t.status === 'DONE').length;
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      status: p.status,
      repoUrl: p.repoUrl,
      progressPercent: tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0,
    };
  });

  const posts = rawPosts.map((p) => {
    const votes = Array.isArray(p.votes) ? p.votes : [];
    const postComments = Array.isArray(p.comments) ? p.comments : [];
    return {
      id: p.id,
      title: p.title,
      type: p.type,
      category: p.category,
      views: p.views ?? 0,
      voteScore: votes.reduce((acc: number, v: any) => acc + (Number(v.value) || 0), 0),
      commentCount: postComments.length,
      hasAcceptedSolution: postComments.some((c: any) => Boolean(c.isAcceptedSolution)),
      createdAt: p.createdAt,
    };
  });

  const skills = rawSkills.map((s) => ({
    id: s.id,
    name: s.skill?.name || 'Skill',
    domain: s.skill?.domain || 'Engineering',
    level: s.skill?.level || 'INTERMEDIATE',
    progress: s.progress ?? 0,
    status: s.status || 'IN_PROGRESS',
  }));

  // Real earned reputation score based on actual contributions
  const computedReputation =
    posts.length * 10 +
    rawComments.length * 5 +
    acceptedCount * 25 +
    passedCount * 20 +
    certificates.length * 50;

  return jsonRes({
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    avatarUrl: u.avatarUrl || undefined,
    headline: u.headline || undefined,
    bio: u.bio || undefined,
    githubUrl: u.githubUrl || undefined,
    role: u.role?.name || 'LEARNER',
    reputation: computedReputation,
    createdAt: u.createdAt,
    stats: {
      certificatesCount: certificates.length,
      projectsCount: projects.length,
      postsCount: posts.length,
      acceptedAnswersCount: acceptedCount,
      commentsCount: rawComments.length,
      passedChallengesCount: passedCount,
      totalContributions,
    },
    activityMap,
    certificates,
    projects,
    posts,
    skills,
  });
};

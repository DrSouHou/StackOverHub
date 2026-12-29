import { SupabaseEnv, sbFetch, getRequestUser, jsonRes, genId } from '../../_lib/supabase';

export const onRequestGet = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const domain = url.searchParams.get('domain');
  const authUser = await getRequestUser(request, env);

  const params: string[] = [
    'isPublished=eq.true',
    'select=*,instructor:User(id,username,fullName),lessons:Lesson(id,title,durationMinutes),exercises:Exercise(id,type,difficulty),enrollments:Enrollment(userId,progressPercent,status,completedAt)',
    'order=createdAt.desc',
  ];
  if (domain && domain !== 'ALL') {
    params.push(`domain=eq.${encodeURIComponent(domain)}`);
  }

  const res = await sbFetch(env, `Course?${params.join('&')}`);
  if (!res.ok) return jsonRes({ error: 'Failed to retrieve courses.' }, 500);
  const courses = (await res.json()) as any[];

  const formatted = courses.map((c) => {
    const lessons = Array.isArray(c.lessons) ? c.lessons : [];
    const exercises = Array.isArray(c.exercises) ? c.exercises : [];
    const enrollments = Array.isArray(c.enrollments) ? c.enrollments : [];
    const myEnrollment = authUser ? enrollments.find((e: any) => e.userId === authUser.id) : null;
    const totalDurationMinutes = lessons.reduce((acc: number, l: any) => acc + (Number(l.durationMinutes) || 0), 0);

    return {
      id: c.id,
      title: c.title,
      slug: c.slug,
      description: c.description,
      domain: c.domain,
      level: c.level,
      thumbnail: c.thumbnail,
      instructor: c.instructor || { id: c.instructorId, username: 'instructor', fullName: 'Instructor' },
      lessonCount: lessons.length,
      exerciseCount: exercises.length,
      totalDurationMinutes,
      enrollment: myEnrollment
        ? {
            progressPercent: myEnrollment.progressPercent ?? 0,
            status: myEnrollment.status,
            completedAt: myEnrollment.completedAt,
          }
        : null,
    };
  });

  return jsonRes(formatted);
};

export const onRequestPost = async (context: { request: Request; env: SupabaseEnv }) => {
  const { request, env } = context;
  const authUser = await getRequestUser(request, env);
  if (!authUser) return jsonRes({ error: 'Authentication required.' }, 401);
  const role = String(authUser.role || '').toUpperCase();
  if (role !== 'INSTRUCTOR' && role !== 'ADMIN') {
    return jsonRes({ error: 'Only instructors and admins can create courses.' }, 403);
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return jsonRes({ error: 'Invalid JSON body.' }, 400);
  }

  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const domain = String(body.domain || 'Web Dev').trim();
  const level = String(body.level || 'BEGINNER').trim().toUpperCase();
  if (!title || !description) return jsonRes({ error: 'Title and description are required.' }, 400);

  const id = genId('crs');
  const slug =
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80) +
    '-' +
    Math.random().toString(36).slice(2, 6);
  const now = new Date().toISOString();

  const createRes = await sbFetch(env, 'Course', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      id,
      title,
      slug,
      description,
      domain,
      level,
      isPublished: true,
      instructorId: authUser.id,
      createdAt: now,
      updatedAt: now,
    }),
  });

  if (!createRes.ok) {
    const txt = await createRes.text();
    return jsonRes({ error: `Failed to create course: ${txt.slice(0, 180)}` }, 500);
  }

  if (body.lessonTitle) {
    await sbFetch(env, 'Lesson', {
      method: 'POST',
      body: JSON.stringify({
        id: genId('les'),
        courseId: id,
        title: String(body.lessonTitle).trim(),
        slug: 'lesson-1-' + Math.random().toString(36).slice(2, 6),
        description: description.slice(0, 140),
        content: String(body.lessonContent || 'Lesson content coming soon.'),
        orderIndex: 1,
        durationMinutes: 20,
        createdAt: now,
        updatedAt: now,
      }),
    });
  }

  const rows = (await createRes.json()) as any[];
  return jsonRes(rows[0] || { id, title, slug, description, domain, level }, 201);
};

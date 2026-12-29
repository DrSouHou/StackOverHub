import { SupabaseEnv, sbFetch, getRequestUser, jsonRes } from '../../_lib/supabase';

export const onRequestGet = async (context: {
  request: Request;
  env: SupabaseEnv;
  params: { id: string };
}) => {
  const { request, env, params } = context;
  const courseId = String(params.id || '');
  const authUser = await getRequestUser(request, env);

  const res = await sbFetch(
    env,
    `Course?id=eq.${encodeURIComponent(courseId)}&select=*,instructor:User(id,username,fullName,headline),lessons:Lesson(*,exercises:Exercise(*)),exercises:Exercise(*),enrollments:Enrollment(userId,progressPercent,status,completedAt)&limit=1`
  );
  if (!res.ok) return jsonRes({ error: 'Failed to retrieve course details.' }, 500);
  const rows = (await res.json()) as any[];
  if (!rows?.length) return jsonRes({ error: 'Course not found.' }, 404);

  const course = rows[0];
  const lessons = (Array.isArray(course.lessons) ? course.lessons : []).sort(
    (a: any, b: any) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
  );
  const enrollments = Array.isArray(course.enrollments) ? course.enrollments : [];
  const myEnrollment = authUser ? enrollments.find((e: any) => e.userId === authUser.id) : null;

  return jsonRes({
    ...course,
    lessons,
    lessonCount: lessons.length,
    exerciseCount: Array.isArray(course.exercises) ? course.exercises.length : 0,
    totalDurationMinutes: lessons.reduce((acc: number, l: any) => acc + (Number(l.durationMinutes) || 0), 0),
    enrollment: myEnrollment
      ? {
          progressPercent: myEnrollment.progressPercent ?? 0,
          status: myEnrollment.status,
          completedAt: myEnrollment.completedAt,
        }
      : null,
  });
};

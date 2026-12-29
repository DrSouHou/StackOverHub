const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testPrisma() {
  console.log('Testing Prisma queries across all entities...');

  const [users, posts, courses, projects, certs, skills, reports] = await Promise.all([
    prisma.user.findMany({ include: { role: true } }),
    prisma.post.findMany({ include: { author: true, comments: true, votes: true } }),
    prisma.course.findMany({ include: { lessons: true, exercises: true } }),
    prisma.project.findMany({ include: { tasks: true, members: true } }),
    prisma.certificate.findMany({ include: { skill: true, user: true } }),
    prisma.skill.findMany(),
    prisma.report.findMany(),
  ]);

  console.log(`✓ Users: ${users.length} (Roles: ${users.map(u => u.role.name).join(', ')})`);
  console.log(`✓ Posts: ${posts.length} (Sample title: "${posts[0].title.slice(0, 35)}...")`);
  console.log(`✓ Courses: ${courses.length} (Lessons: ${courses.reduce((a, c) => a + c.lessons.length, 0)}, Exercises: ${courses.reduce((a, c) => a + c.exercises.length, 0)})`);
  console.log(`✓ Projects: ${projects.length} (Tasks total: ${projects.reduce((a, p) => a + p.tasks.length, 0)})`);
  console.log(`✓ Certificates: ${certs.length} (Number: ${certs[0].certificateNumber}, Hash: ${certs[0].verificationHash.slice(0, 16)}...)`);
  console.log(`✓ Skills: ${skills.length} (Sample: ${skills[0].name})`);
  console.log(`✓ Moderation Reports: ${reports.length} (Reason: ${reports[0].reason})`);

  console.log('\n🌟 ALL PRISMA DATABASE ENTITIES VERIFIED IN REAL-TIME!');
}

testPrisma()
  .catch(e => {
    console.error('Prisma query test failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());


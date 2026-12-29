import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting StackOverHub Database Seeding...');

  // Clear existing data in reverse order of foreign keys
  await prisma.agentSession.deleteMany();
  await prisma.report.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.userSkill.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.exercise.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.course.deleteMany();
  await prisma.task.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.vote.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.communityMember.deleteMany();
  await prisma.community.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();

  // 1. Roles
  const roles = await Promise.all([
    prisma.role.create({
      data: {
        name: 'ADMIN',
        description: 'System administrator with complete access to users, audit logs, and configurations.'
      }
    }),
    prisma.role.create({
      data: {
        name: 'INSTRUCTOR',
        description: 'Course creator, reviewer and mentor responsible for evaluating exercises and granting certificates.'
      }
    }),
    prisma.role.create({
      data: {
        name: 'MODERATOR',
        description: 'Community health monitor reviewing reported posts, comments, and member actions.'
      }
    }),
    prisma.role.create({
      data: {
        name: 'LEARNER',
        description: 'Student, engineer and community participant building projects and earning certificates.'
      }
    }),
    prisma.role.create({
      data: {
        name: 'VISITOR',
        description: 'Public visitor browsing learning paths, open projects, and community questions.'
      }
    }),
  ]);

  const roleMap = Object.fromEntries(roles.map(r => [r.name, r.id]));

  // Common password hash for test accounts
  const passwordHash = await bcrypt.hash('password123', 10);

  // 2. Users (5 Distinct Demo Personas for instant testing)
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@stackoverhub.io',
      username: 'alex.admin',
      fullName: 'Alexander Wright',
      passwordHash,
      roleId: roleMap['ADMIN'],
      headline: 'Platform Architect & Lead Administrator',
      bio: 'Oversees infrastructure reliability, role permissions, and platform growth.',
      reputation: 980,
    }
  });

  const instructorUser = await prisma.user.create({
    data: {
      email: 'instructor@stackoverhub.io',
      username: 'sarah.instructor',
      fullName: 'Sarah Lin, PhD',
      passwordHash,
      roleId: roleMap['INSTRUCTOR'],
      headline: 'Senior Distributed Systems Architect & Course Author',
      bio: 'Author of advanced curriculum in Node.js, Web Architecture, and Data Modeling.',
      reputation: 1540,
    }
  });

  const moderatorUser = await prisma.user.create({
    data: {
      email: 'moderator@stackoverhub.io',
      username: 'marcus.mod',
      fullName: 'Marcus Vance',
      passwordHash,
      roleId: roleMap['MODERATOR'],
      headline: 'Senior Community Lead & Code Quality Advocate',
      bio: 'Ensuring respectful, constructive, and accurate technical exchanges across all channels.',
      reputation: 740,
    }
  });

  const learnerUser = await prisma.user.create({
    data: {
      email: 'learner@stackoverhub.io',
      username: 'david.learner',
      fullName: 'David Kalu',
      passwordHash,
      roleId: roleMap['LEARNER'],
      headline: 'Full-Stack Software Apprentice & Open Source Contributor',
      bio: 'Passionate about React, robust APIs, and sandboxed browser tooling.',
      reputation: 420,
    }
  });

  const visitorUser = await prisma.user.create({
    data: {
      email: 'visitor@stackoverhub.io',
      username: 'clara.visitor',
      fullName: 'Clara Oswald',
      passwordHash,
      roleId: roleMap['VISITOR'],
      headline: 'Aspiring Technical Explorer',
      bio: 'Discovering programming foundations and evaluating StackOverHub tracks.',
      reputation: 50,
    }
  });

  // 3. Communities
  const webCommunity = await prisma.community.create({
    data: {
      name: 'Web Engineering & Architecture',
      slug: 'web-engineering',
      description: 'Discussions on React, modern DOM APIs, performance optimizations, and design systems.',
      icon: 'globe'
    }
  });

  const backendCommunity = await prisma.community.create({
    data: {
      name: 'Backend & Distributed Systems',
      slug: 'backend-systems',
      description: 'PostgreSQL optimization, REST/gRPC patterns, microservices, and database indexing.',
      icon: 'server'
    }
  });

  const aiCommunity = await prisma.community.create({
    data: {
      name: 'AI Engineering & Agents',
      slug: 'ai-engineering',
      description: 'Practical LLM orchestration, structured output generation, RAG, and AI developer tooling.',
      icon: 'bot'
    }
  });

  // 4. Community Members
  await Promise.all([
    prisma.communityMember.create({
      data: { communityId: webCommunity.id, userId: learnerUser.id, role: 'MEMBER' }
    }),
    prisma.communityMember.create({
      data: { communityId: webCommunity.id, userId: instructorUser.id, role: 'ADMIN' }
    }),
    prisma.communityMember.create({
      data: { communityId: backendCommunity.id, userId: learnerUser.id, role: 'MEMBER' }
    }),
    prisma.communityMember.create({
      data: { communityId: backendCommunity.id, userId: instructorUser.id, role: 'ADMIN' }
    }),
    prisma.communityMember.create({
      data: { communityId: aiCommunity.id, userId: moderatorUser.id, role: 'MODERATOR' }
    }),
  ]);

  // 5. Posts (Questions, Solutions, Discussions)
  const post1 = await prisma.post.create({
    data: {
      title: 'How to safely isolate user-submitted JS code in a browser sandbox iframe?',
      slug: 'how-to-safely-isolate-user-submitted-js-code',
      content: `I am developing a browser-based IDE (StackOverHub Studio) and need to render user-written HTML/CSS/JS without allowing scripts to access the host app's localStorage, cookies, or top-level window.

### Current Implementation:
\`\`\`html
<iframe srcdoc="<h1>Hello</h1>" sandbox="allow-scripts"></iframe>
\`\`\`

Is omitting \`allow-same-origin\` sufficient to ensure complete cross-origin isolation? What are the key traps?`,
      type: 'QUESTION',
      status: 'RESOLVED',
      category: 'Web Dev',
      tags: 'iframe,security,sandbox,javascript,isolation',
      views: 312,
      isPinned: true,
      authorId: learnerUser.id,
      communityId: webCommunity.id,
    }
  });

  const post2 = await prisma.post.create({
    data: {
      title: 'Guide: Structuring Clean RBAC Middleware in Express with TypeScript',
      slug: 'structuring-clean-rbac-middleware-express-ts',
      content: `Role-Based Access Control (RBAC) often becomes tangled when permission checks are scattered across route handlers.

Here is an architectural pattern using higher-order functions:
\`\`\`typescript
export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};
\`\`\`

What strategies do you recommend for dynamic resource-level permissions (e.g. only project owners can edit project settings)?`,
      type: 'SOLUTION',
      status: 'OPEN',
      category: 'Backend',
      tags: 'typescript,express,rbac,security,architecture',
      views: 540,
      isPinned: false,
      authorId: instructorUser.id,
      communityId: backendCommunity.id,
    }
  });

  const post3 = await prisma.post.create({
    data: {
      title: 'Best practices for human-in-the-loop AI agents when modifying project code or tasks',
      slug: 'best-practices-human-in-the-loop-ai-agents',
      content: `When autonomous agents (like HubAgent) propose file edits or project task creation, should we require synchronous modal confirmations or an undo-stack?

In our testing, high-confidence automated task creation works well, but file diffs must always be explicitly accepted or rejected. Let's discuss community experiences!`,
      type: 'DISCUSSION',
      status: 'OPEN',
      category: 'AI',
      tags: 'ai-agents,ux,diffs,automation,safety',
      views: 198,
      isPinned: false,
      authorId: moderatorUser.id,
      communityId: aiCommunity.id,
    }
  });

  // 6. Comments (Answers & Nested Comments)
  const comment1 = await prisma.comment.create({
    data: {
      postId: post1.id,
      authorId: instructorUser.id,
      content: `Yes! Omitting \`allow-same-origin\` forces the iframe into a unique opaque origin (\`null\`). 

This guarantees:
1. The script inside cannot read \`window.parent.document\` or cookies.
2. It cannot access \`localStorage\` or IndexedDB of your main domain.
3. PostMessage can be used for bidirectional communication (e.g. intercepting \`console.log\` output).

Make sure to also include \`allow-modals="false"\` or avoid \`allow-top-navigation\` so user code cannot escape or spoof dialogs.`,
      isAcceptedSolution: true,
    }
  });

  const comment2 = await prisma.comment.create({
    data: {
      postId: post1.id,
      authorId: learnerUser.id,
      parentId: comment1.id,
      content: 'Thank you Sarah! This solved our exact studio security requirement perfectly.',
      isAcceptedSolution: false,
    }
  });

  // 7. Votes
  await Promise.all([
    prisma.vote.create({
      data: { userId: instructorUser.id, postId: post1.id, value: 1 }
    }),
    prisma.vote.create({
      data: { userId: moderatorUser.id, postId: post1.id, value: 1 }
    }),
    prisma.vote.create({
      data: { userId: learnerUser.id, commentId: comment1.id, value: 1 }
    }),
    prisma.vote.create({
      data: { userId: adminUser.id, commentId: comment1.id, value: 1 }
    }),
    prisma.vote.create({
      data: { userId: learnerUser.id, postId: post2.id, value: 1 }
    }),
  ]);

  // 8. Projects
  const project1 = await prisma.project.create({
    data: {
      title: 'StackOverHub Studio IDE Core Engine',
      slug: 'stackoverhub-studio-ide-core',
      description: 'In-browser multi-file IDE with live sandboxed preview, console log capture, and HubAgent diff proposals.',
      objectives: '1. Monaco editor integration\n2. Sandboxed iframe runner\n3. Responsive split pane layout\n4. AI code mutation approval flow',
      repoUrl: 'https://github.com/stackoverhub/studio-engine',
      demoUrl: 'https://studio.stackoverhub.io',
      status: 'IN_PROGRESS',
      isPublic: true,
      ownerId: instructorUser.id,
    }
  });

  const project2 = await prisma.project.create({
    data: {
      title: 'Verifiable Skill Certificate Generator',
      slug: 'verifiable-skill-certificate-generator',
      description: 'Digital credentialing microservice producing cryptographic verification cards and printable diplomas.',
      objectives: 'Build tamper-proof certificate validation system linked to real learner exam results.',
      repoUrl: 'https://github.com/stackoverhub/cert-engine',
      status: 'IN_PROGRESS',
      isPublic: true,
      ownerId: learnerUser.id,
    }
  });

  // 9. Project Members
  await Promise.all([
    prisma.projectMember.create({
      data: { projectId: project1.id, userId: instructorUser.id, role: 'LEAD' }
    }),
    prisma.projectMember.create({
      data: { projectId: project1.id, userId: learnerUser.id, role: 'DEVELOPER' }
    }),
    prisma.projectMember.create({
      data: { projectId: project1.id, userId: moderatorUser.id, role: 'REVIEWER' }
    }),
    prisma.projectMember.create({
      data: { projectId: project2.id, userId: learnerUser.id, role: 'LEAD' }
    }),
  ]);

  // 10. Tasks (Kanban Board)
  await Promise.all([
    prisma.task.create({
      data: {
        projectId: project1.id,
        title: 'Configure Monaco Editor theme to Deep Charcoal Navy (#30364F)',
        description: 'Ensure syntax highlighting matches the warm editorial palette.',
        status: 'DONE',
        priority: 'HIGH',
        position: 0,
        assigneeId: learnerUser.id,
        createdById: instructorUser.id,
        deadline: new Date(Date.now() - 86400000 * 2),
      }
    }),
    prisma.task.create({
      data: {
        projectId: project1.id,
        title: 'Implement bidirectional console log relay between iframe and Studio panel',
        description: 'Capture console.log, info, warn, and error calls via window.postMessage.',
        status: 'IN_PROGRESS',
        priority: 'URGENT',
        position: 1,
        assigneeId: learnerUser.id,
        createdById: instructorUser.id,
        deadline: new Date(Date.now() + 86400000 * 3),
      }
    }),
    prisma.task.create({
      data: {
        projectId: project1.id,
        title: 'Draft HubAgent diff-preview modal with Accept/Reject actions',
        description: 'Prevent autonomous overwriting without explicit user confirmation.',
        status: 'REVIEW',
        priority: 'HIGH',
        position: 2,
        assigneeId: instructorUser.id,
        createdById: instructorUser.id,
        deadline: new Date(Date.now() + 86400000 * 5),
      }
    }),
    prisma.task.create({
      data: {
        projectId: project1.id,
        title: 'Add export to ZIP feature for studio workspace files',
        description: 'Allow learners to download index.html, styles.css, and app.js locally.',
        status: 'TODO',
        priority: 'LOW',
        position: 3,
        assigneeId: learnerUser.id,
        createdById: instructorUser.id,
        deadline: new Date(Date.now() + 86400000 * 10),
      }
    }),
  ]);

  // 11. Courses & Learning Paths
  const course1 = await prisma.course.create({
    data: {
      title: 'Modern Web Architecture & React Mastery',
      slug: 'modern-web-architecture-react-mastery',
      description: 'Master advanced component lifecycles, sandboxed DOM execution, Tailwind CSS design tokens, and state management.',
      domain: 'Web Dev',
      level: 'INTERMEDIATE',
      instructorId: instructorUser.id,
      isPublished: true,
    }
  });

  const course2 = await prisma.course.create({
    data: {
      title: 'Backend Engineering with Node.js & Distributed PostgreSQL',
      slug: 'backend-engineering-nodejs-postgresql',
      description: 'Build enterprise-grade REST APIs, enforce RBAC middleware, optimize relational queries, and secure session credentials.',
      domain: 'Databases',
      level: 'ADVANCED',
      instructorId: instructorUser.id,
      isPublished: true,
    }
  });

  const course3 = await prisma.course.create({
    data: {
      title: 'AI Agent Architecture & LLM Tool Calling',
      slug: 'ai-agent-architecture-llm-tools',
      description: 'Construct resilient AI agents like HubAgent featuring multi-modal context injection, code diff proposals, and safe execution bounds.',
      domain: 'AI',
      level: 'ADVANCED',
      instructorId: instructorUser.id,
      isPublished: true,
    }
  });

  // 12. Lessons
  const lesson1 = await prisma.lesson.create({
    data: {
      courseId: course1.id,
      title: 'Editorial Design Systems with Tailwind & CSS Custom Properties',
      slug: 'editorial-design-systems-tailwind',
      description: 'Learn how to banish generic AI neon clichés and build high-contrast craftsman technical interfaces.',
      content: `## The Craftsman Technical Aesthetic

Modern professional tools like **Linear**, **Notion**, and **Read.cv** share a deliberate design ethos:
- **No AI Slop:** No neon violet gradients or fuzzy glowing drop-shadows.
- **Physical Paper Metaphors:** Grounded warm creams (\`#F0F0DB\`), warm sand tones (\`#E1D9BC\`), and crisp charcoal navy ink (\`#30364F\`).
- **Precision 1px Borders:** Architectural dividers (\`#ACBAC4\`) instead of floating orbs.
- **Typographic Rhythm:** Crisp monospace for technical data paired with high-legibility geometric sans-serif for prose.`,
      orderIndex: 1,
      durationMinutes: 20,
    }
  });

  const lesson2 = await prisma.lesson.create({
    data: {
      courseId: course1.id,
      title: 'Sandboxed In-Browser Execution & Monaco Editor Integration',
      slug: 'sandboxed-execution-monaco-editor',
      description: 'Implement secure client-side code playgrounds using Monaco Editor and isolated iframe runners.',
      content: `## In-Browser Studio Architecture

To give developers instant feedback without spinning up heavy cloud containers, we can orchestrate a sandboxed iframe.

Key security headers & attributes:
\`\`\`html
<iframe
  sandbox="allow-scripts"
  srcdoc="<html>...</html>"
/>
\`\`\`

By avoiding \`allow-same-origin\`, the untrusted code cannot tamper with the host application.`,
      orderIndex: 2,
      durationMinutes: 35,
    }
  });

  // 13. Enrollments
  await prisma.enrollment.create({
    data: {
      userId: learnerUser.id,
      courseId: course1.id,
      progressPercent: 75.0,
      status: 'IN_PROGRESS',
    }
  });

  await prisma.enrollment.create({
    data: {
      userId: learnerUser.id,
      courseId: course2.id,
      progressPercent: 100.0,
      status: 'COMPLETED',
      completedAt: new Date(Date.now() - 86400000 * 5),
    }
  });

  // 14. Exercises
  const exercise1 = await prisma.exercise.create({
    data: {
      courseId: course1.id,
      lessonId: lesson2.id,
      title: 'Build an Interactive DOM Counter in StackOverHub Studio',
      instructions: 'Write HTML, CSS, and JS that displays a counter initialized at 0 with Increment and Decrement buttons.',
      initialCode: `<div id="counter-app">\n  <h2 id="count">0</h2>\n  <button id="inc">Increment</button>\n  <button id="dec">Decrement</button>\n</div>`,
      solutionCode: `<div id="counter-app">\n  <h2 id="count">0</h2>\n  <button id="inc">+</button>\n  <button id="dec">-</button>\n</div>\n<script>\nlet count = 0;\nconst display = document.getElementById('count');\ndocument.getElementById('inc').onclick = () => { count++; display.textContent = count; };\ndocument.getElementById('dec').onclick = () => { count--; display.textContent = count; };\n</script>`,
      difficulty: 'MEDIUM',
      type: 'CODING_CHALLENGE',
      validationCriteria: 'DOM updates correctly on button clicks and displays zero or positive/negative counts.',
    }
  });

  // 15. Submissions
  await prisma.submission.create({
    data: {
      exerciseId: exercise1.id,
      userId: learnerUser.id,
      code: '// Learner submitted solution with event listeners\nconst countEl = document.getElementById("count");',
      status: 'PASSED',
      score: 95.0,
      feedback: 'Excellent clean event binding and state isolation.',
      reviewedById: instructorUser.id,
      reviewedAt: new Date(Date.now() - 86400000),
    }
  });

  // 16. Skills
  const skillReact = await prisma.skill.create({
    data: {
      name: 'Modern Web Architecture & Studio Engineering',
      slug: 'web-architecture-studio',
      domain: 'Web Dev',
      description: 'Proficiency in sandboxed web environments, Monaco IDE configuration, and responsive craftsmanship.',
      criteria: 'Pass Course 1 exercises with score >= 90% and build a live Studio project.',
      level: 'ADVANCED',
    }
  });

  const skillBackend = await prisma.skill.create({
    data: {
      name: 'Distributed Backend & RBAC Security',
      slug: 'distributed-backend-rbac',
      domain: 'Backend',
      description: 'Mastery of Express REST APIs, Prisma schema modeling, and strict role authorization middleware.',
      criteria: 'Complete Backend Engineering course and implement zero-trust role guards.',
      level: 'EXPERT',
    }
  });

  // 17. UserSkills
  await prisma.userSkill.create({
    data: {
      userId: learnerUser.id,
      skillId: skillReact.id,
      status: 'IN_PROGRESS',
      progress: 75,
    }
  });

  await prisma.userSkill.create({
    data: {
      userId: learnerUser.id,
      skillId: skillBackend.id,
      status: 'VALIDATED',
      progress: 100,
      verifiedAt: new Date(Date.now() - 86400000 * 5),
    }
  });

  // 18. Certificates
  await prisma.certificate.create({
    data: {
      certificateNumber: 'CERT-SO-2026-X892',
      userId: learnerUser.id,
      skillId: skillBackend.id,
      courseId: course2.id,
      issueDate: new Date(Date.now() - 86400000 * 5),
      criteriaLevel: 'Expert Mastery (Pass Score: 98/100)',
      verificationHash: '9f83acde782b130e84c98204b7b629e46a780287a1d12048f02931bcfa654311',
      pdfUrl: '/certificates/CERT-SO-2026-X892.pdf',
      status: 'VALID',
    }
  });

  // 19. Notifications
  await Promise.all([
    prisma.notification.create({
      data: {
        userId: learnerUser.id,
        title: 'Certificate Awarded!',
        message: 'Congratulations! You earned your verifiable certificate: Distributed Backend & RBAC Security.',
        link: '/certificates',
        type: 'SUCCESS',
      }
    }),
    prisma.notification.create({
      data: {
        userId: learnerUser.id,
        title: 'New Answer on Your Question',
        message: 'Sarah Lin marked an accepted solution on "How to safely isolate user-submitted JS code".',
        link: '/community/post-1',
        type: 'INFO',
      }
    }),
    prisma.notification.create({
      data: {
        userId: moderatorUser.id,
        title: 'New Moderation Queue Item',
        message: 'A post was reported for potential off-topic self-promotion.',
        link: '/moderation',
        type: 'WARNING',
      }
    }),
  ]);

  // 20. Reports (Moderation Queue)
  await prisma.report.create({
    data: {
      reporterId: learnerUser.id,
      targetType: 'POST',
      targetId: post3.id,
      reason: 'OFF_TOPIC',
      details: 'Check if this discussion matches the active AI community guidelines.',
      status: 'PENDING',
    }
  });

  // 21. AgentSessions (HubAgent History)
  await prisma.agentSession.create({
    data: {
      userId: learnerUser.id,
      title: 'Studio Debugging Session: Console Relay',
      mode: 'CODING_ASSISTANT',
      contextData: JSON.stringify({ file: 'app.js', project: 'Studio Sandbox' }),
      messagesJson: JSON.stringify([
        {
          role: 'user',
          content: 'How do I forward console.warn and console.error from the iframe back to my UI?'
        },
        {
          role: 'assistant',
          content: 'You can wrap the native console methods inside the iframe and call window.parent.postMessage with the level and serialized arguments.',
          diffProposal: {
            file: 'app.js',
            originalSnippet: 'console.log("ready");',
            suggestedSnippet: 'const _log = console.log;\nconsole.log = (...args) => { window.parent.postMessage({ type: "CONSOLE_LOG", payload: args }, "*"); _log(...args); };',
            explanation: 'Intercepts console output and dispatches structured postMessage payload.'
          }
        }
      ]),
    }
  });

  console.log('✅ StackOverHub Database Seeding successfully completed with 21 entities!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


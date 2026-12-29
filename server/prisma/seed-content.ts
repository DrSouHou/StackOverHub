import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('📚 Enriching StackOverHub Supabase database with real learning content...');

  const instructor =
    (await prisma.user.findFirst({ where: { role: { name: 'INSTRUCTOR' } } })) ||
    (await prisma.user.findFirst({ where: { role: { name: 'ADMIN' } } })) ||
    (await prisma.user.findFirst());

  const learner =
    (await prisma.user.findFirst({ where: { role: { name: 'LEARNER' } } })) || instructor;

  if (!instructor || !learner) {
    throw new Error('No users found in database. Run prisma/seed.ts first.');
  }

  // Ensure Skills exist
  const skillsData = [
    {
      name: 'Python 3 & Algorithmic Problem Solving',
      slug: 'python-algorithms',
      domain: 'Programming',
      description: 'Write clean, efficient Python 3 programs covering data structures, complexity analysis, and stdin/stdout processing.',
      criteria: 'Pass sorting/search coding challenge and submit a complexity analysis mini-project.',
      level: 'INTERMEDIATE',
    },
    {
      name: 'Relational Databases & SQL Mastery',
      slug: 'sql-relational-db',
      domain: 'Databases',
      description: 'Design normalized schemas, write complex JOINs, aggregations, CTEs, and window functions in PostgreSQL and SQLite.',
      criteria: 'Complete schema normalization lab and pass SQL analytical query challenge.',
      level: 'INTERMEDIATE',
    },
    {
      name: 'C/C++ Systems Programming',
      slug: 'cpp-systems',
      domain: 'Programming',
      description: 'Master pointers, dynamic memory safety, STL containers, and graph algorithms in modern C and C++.',
      criteria: 'Pass memory-safe C array lab and C++ BFS shortest-path challenge.',
      level: 'ADVANCED',
    },
    {
      name: 'AI Agent & Tool Calling Engineering',
      slug: 'ai-agent-engineering',
      domain: 'AI',
      description: 'Architect reliable LLM-powered workflows with streaming SSE, structured outputs, tool calling, and human-in-the-loop safety.',
      criteria: 'Build and review a streaming tool-calling agent mini-project.',
      level: 'ADVANCED',
    },
  ];

  const skillMap = new Map<string, string>();
  for (const s of skillsData) {
    const upserted = await prisma.skill.upsert({
      where: { slug: s.slug },
      update: {},
      create: s,
    });
    skillMap.set(s.slug, upserted.id);
  }

  // Add 2 new complete courses + enrich existing courses so EVERY course has real lessons & exercises
  const newCourses = [
    {
      title: 'Python 3 & Algorithms Mastery',
      slug: 'python-3-algorithms-mastery',
      description: 'A practical path from Python fundamentals and clean I/O pipelines to binary search, hash maps, recursion, and Big-O optimization.',
      domain: 'Programming',
      level: 'INTERMEDIATE',
      lessons: [
        {
          title: '1. Clean Input Parsing & Data Structures',
          slug: 'py-clean-input-parsing',
          description: 'Master sys.stdin, list comprehensions, dictionaries, and defensive type parsing.',
          durationMinutes: 25,
          orderIndex: 1,
          content: `# Clean Input Parsing & Data Structures in Python 3\n\nReliable CLI and judge programs separate **input parsing**, **pure computation**, and **output formatting**.\n\n\`\`\`python\nimport sys\n\nlines = [line.strip() for line in sys.stdin.read().splitlines() if line.strip()]\nif not lines:\n    print("No input provided", file=sys.stderr)\n    sys.exit(1)\n\nscores = [int(x) for x in lines[0].split()]\nprint(f"Count={len(scores)}, Avg={sum(scores)/len(scores):.2f}")\n\`\`\`\n\n### Key Habits\n- Prefer \`sys.stdin.read().splitlines()\` over unguarded \`input()\` loops.\n- Guard division operations against empty sequences.\n- Use \`dict.get(key, 0)\` or \`collections.Counter\` for frequency maps.`,
        },
        {
          title: '2. Sorting, Binary Search & Big-O Analysis',
          slug: 'py-sorting-binary-search',
          description: 'Understand O(n log n) Timsort and O(log n) binary search with step traces.',
          durationMinutes: 30,
          orderIndex: 2,
          content: `# Sorting & Binary Search\n\nBinary search halves the remaining search space on every step, reducing lookup from **O(n)** to **O(log n)**.\n\n\`\`\`python\ndef binary_search(arr: list[int], target: int) -> int:\n    low, high = 0, len(arr) - 1\n    while low <= high:\n        mid = (low + high) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return -1\n\`\`\`\n\nTry loading **Preset 2 (Binary Search & Sorting)** in StackOverHub Studio to step through each iteration live.`,
        },
        {
          title: '3. Frequency Maps, Sets & Sliding Window',
          slug: 'py-frequency-sliding-window',
          description: 'Solve common interview and analytics problems in linear O(n) time.',
          durationMinutes: 25,
          orderIndex: 3,
          content: `# Hash Maps & Sliding Window\n\nWhenever you see nested loops checking duplicates or counts, a **set** or **dictionary** usually collapses **O(n²)** into **O(n)**.\n\n\`\`\`python\nfrom collections import Counter\n\ntokens = ["python", "sql", "python", "c", "sql", "python"]\nfreq = Counter(tokens)\nprint("Most common:", freq.most_common(1)[0])\n\`\`\``,
        },
      ],
      exercises: [
        {
          title: 'Binary Search Step Tracer',
          instructions: 'Read a sorted list of integers and a target value from stdin. Output the index found (or -1) along with the number of midpoint comparisons performed.',
          difficulty: 'MEDIUM',
          type: 'CODING_CHALLENGE',
          validationCriteria: 'Correct O(log n) implementation with accurate step count and empty-input guard.',
          initialCode: 'import sys\n\n# Read line 1 (numbers) and line 2 (target)\n',
        },
        {
          title: 'Log Frequency Analyzer Mini-Project',
          instructions: 'Build a Python 3 script that aggregates HTTP status codes and top 3 endpoints from log lines, outputting a formatted summary table.',
          difficulty: 'HARD',
          type: 'MINI_PROJECT',
          validationCriteria: 'Clean function decomposition, handles malformed lines gracefully, accurate aggregation.',
          initialCode: '# Implement parse_logs(lines) and print summary\n',
        },
      ],
    },
    {
      title: 'SQL & Relational Database Design',
      slug: 'sql-relational-database-design',
      description: 'Learn schema normalization, foreign keys, indexing, JOIN strategies, CTEs, and window functions using live SQLite 3 queries in Studio.',
      domain: 'Databases',
      level: 'INTERMEDIATE',
      lessons: [
        {
          title: '1. Normalization & Foreign Key Integrity',
          slug: 'sql-normalization-fk',
          description: 'Model 1-to-N and N-to-M relationships cleanly without redundant data.',
          durationMinutes: 20,
          orderIndex: 1,
          content: `# Relational Schema Design\n\nGood schemas enforce invariants at the database layer using **PRIMARY KEY**, **FOREIGN KEY**, **UNIQUE**, and **NOT NULL** constraints.\n\n\`\`\`sql\nCREATE TABLE learners (\n  id INTEGER PRIMARY KEY,\n  full_name TEXT NOT NULL,\n  track TEXT NOT NULL\n);\n\nCREATE TABLE enrollments (\n  id INTEGER PRIMARY KEY,\n  learner_id INTEGER NOT NULL REFERENCES learners(id),\n  course_title TEXT NOT NULL,\n  score INTEGER CHECK (score BETWEEN 0 AND 100)\n);\n\`\`\``,
        },
        {
          title: '2. JOINs, GROUP BY & HAVING',
          slug: 'sql-joins-groupby',
          description: 'Combine normalized tables and compute reliable summary metrics.',
          durationMinutes: 25,
          orderIndex: 2,
          content: `# Analytical Aggregations with JOIN & GROUP BY\n\n\`\`\`sql\nSELECT\n  l.track,\n  COUNT(e.id) AS total_enrollments,\n  ROUND(AVG(e.score), 2) AS avg_score\nFROM learners l\nJOIN enrollments e ON e.learner_id = l.id\nGROUP BY l.track\nHAVING COUNT(e.id) >= 1\nORDER BY avg_score DESC;\n\`\`\``,
        },
        {
          title: '3. CTEs & Window Functions (RANK, ROW_NUMBER)',
          slug: 'sql-ctes-window',
          description: 'Compute per-category leaderboards and running totals without collapsing rows.',
          durationMinutes: 30,
          orderIndex: 3,
          content: `# Window Functions & CTEs\n\nWindow functions compute aggregates across partitions **without collapsing individual rows**:\n\n\`\`\`sql\nSELECT\n  domain,\n  student,\n  points,\n  RANK() OVER (PARTITION BY domain ORDER BY points DESC) AS domain_rank\nFROM submissions\nORDER BY domain, domain_rank;\n\`\`\`\n\nOpen **SQL (SQLite 3)** mode in StackOverHub Studio to run this query immediately.`,
        },
      ],
      exercises: [
        {
          title: 'Top Scorers Per Track Query',
          instructions: 'Write a SQL query using a CTE and RANK() window function to return the top 2 learners in each learning track.',
          difficulty: 'MEDIUM',
          type: 'CODING_CHALLENGE',
          validationCriteria: 'Valid SQLite/PostgreSQL syntax using PARTITION BY and ORDER BY.',
          initialCode: '-- Write your CTE + RANK() query here\n',
        },
      ],
    },
  ];

  for (const c of newCourses) {
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: { isPublished: true },
      create: {
        title: c.title,
        slug: c.slug,
        description: c.description,
        domain: c.domain,
        level: c.level,
        isPublished: true,
        instructorId: instructor.id,
      },
    });

    for (const l of c.lessons) {
      const existingLesson = await prisma.lesson.findFirst({
        where: { courseId: course.id, slug: l.slug },
      });
      if (!existingLesson) {
        await prisma.lesson.create({
          data: {
            courseId: course.id,
            ...l,
          },
        });
      }
    }

    for (const ex of c.exercises) {
      const existingEx = await prisma.exercise.findFirst({
        where: { courseId: course.id, title: ex.title },
      });
      if (!existingEx) {
        await prisma.exercise.create({
          data: {
            courseId: course.id,
            ...ex,
          },
        });
      }
    }
  }

  // Enrich any existing courses that currently have 0 lessons (like "AI Agent Architecture & LLM Tool Calling")
  const existingCourses = await prisma.course.findMany({
    include: { lessons: true, exercises: true },
  });

  for (const ec of existingCourses) {
    if (ec.lessons.length === 0) {
      await prisma.lesson.createMany({
        data: [
          {
            courseId: ec.id,
            title: `1. Core Concepts & Architecture (${ec.domain})`,
            slug: `${ec.slug}-intro-1`,
            description: `Understand the core architecture, constraints, and real-world engineering patterns in ${ec.title}.`,
            durationMinutes: 25,
            orderIndex: 1,
            content: `# ${ec.title}: Core Architecture\n\nIn this module, you'll explore the key building blocks behind **${ec.title}**.\n\n### Objectives\n- Understand data flow and separation of concerns\n- Design safe, observable API boundaries\n- Validate inputs and handle failure modes gracefully\n\nOpen **StackOverHub Studio** to experiment with code examples alongside this lesson.`,
          },
          {
            courseId: ec.id,
            title: `2. Hands-On Implementation & Streaming`,
            slug: `${ec.slug}-impl-2`,
            description: 'Build a working prototype with clean error handling and structured outputs.',
            durationMinutes: 30,
            orderIndex: 2,
            content: `# Hands-On Implementation\n\n### Engineering Checklist\n1. Define explicit schemas for tool inputs and responses.\n2. Stream incremental tokens via Server-Sent Events (\`text/event-stream\`).\n3. Always require human confirmation before mutating project data.\n4. Log latency and fallback cleanly when upstream providers rate-limit.`,
          },
        ],
      });
    }

    if (ec.exercises.length === 0) {
      await prisma.exercise.create({
        data: {
          courseId: ec.id,
          title: `${ec.title} — Applied Capstone Challenge`,
          instructions: `Design and implement a verified solution applying the core principles from ${ec.title}. Submit your working code for instructor review.`,
          difficulty: 'MEDIUM',
          type: 'MINI_PROJECT',
          validationCriteria: 'Clean architecture, input validation, error handling, and documented output.',
        },
      });
    }
  }

  // Ensure learner has 2+ valid certificates for the Certifications page & verification showcase
  const pythonCourse = await prisma.course.findUnique({ where: { slug: 'python-3-algorithms-mastery' } });
  const sqlCourse = await prisma.course.findUnique({ where: { slug: 'sql-relational-database-design' } });

  const extraCerts = [
    {
      certificateNumber: 'SOH-2026-481204',
      skillId: skillMap.get('python-algorithms')!,
      courseId: pythonCourse?.id || null,
      criteriaLevel: 'INTERMEDIATE_VERIFIED',
    },
    {
      certificateNumber: 'SOH-2026-739152',
      skillId: skillMap.get('sql-relational-db')!,
      courseId: sqlCourse?.id || null,
      criteriaLevel: 'INTERMEDIATE_VERIFIED',
    },
  ];

  for (const cert of extraCerts) {
    const exists = await prisma.certificate.findUnique({
      where: { certificateNumber: cert.certificateNumber },
    });
    if (!exists) {
      const hash = crypto
        .createHash('sha256')
        .update(`${learner.id}:${cert.certificateNumber}:${cert.skillId}`)
        .digest('hex');
      await prisma.certificate.create({
        data: {
          certificateNumber: cert.certificateNumber,
          userId: learner.id,
          skillId: cert.skillId,
          courseId: cert.courseId,
          criteriaLevel: cert.criteriaLevel,
          verificationHash: hash,
          status: 'VALID',
        },
      });
    }
  }

  const [cCount, lCount, eCount, sCount, certCount] = await Promise.all([
    prisma.course.count(),
    prisma.lesson.count(),
    prisma.exercise.count(),
    prisma.skill.count(),
    prisma.certificate.count(),
  ]);

  console.log(`✅ Enrichment complete: Courses=${cCount}, Lessons=${lCount}, Exercises=${eCount}, Skills=${sCount}, Certificates=${certCount}`);
}

main()
  .catch((e) => {
    console.error('❌ Enrichment failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

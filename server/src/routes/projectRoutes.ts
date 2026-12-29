import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authenticate, optionalAuthenticate } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { AuthenticatedRequest } from '../types';

const router = Router();
const prisma = new PrismaClient();

const createProjectSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(120),
    description: z.string().min(10),
    objectives: z.string().min(5),
    repoUrl: z.string().url().optional().or(z.literal('')),
    demoUrl: z.string().url().optional().or(z.literal('')),
    isPublic: z.boolean().default(true),
  }),
});

const createTaskSchema = z.object({
  body: z.object({
    title: z.string().min(3),
    description: z.string().optional(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).default('TODO'),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
    deadline: z.string().optional().nullable(),
    assigneeId: z.string().optional().nullable(),
  }),
});

// List projects
router.get('/', optionalAuthenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const projects = await prisma.project.findMany({
      include: {
        owner: {
          select: { id: true, username: true, fullName: true, avatarUrl: true },
        },
        members: {
          include: {
            user: { select: { id: true, username: true, fullName: true, avatarUrl: true } },
          },
        },
        tasks: {
          select: { id: true, status: true, priority: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const formatted = projects.map(p => {
      const totalTasks = p.tasks.length;
      const completedTasks = p.tasks.filter(t => t.status === 'DONE').length;
      const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        objectives: p.objectives,
        repoUrl: p.repoUrl,
        demoUrl: p.demoUrl,
        status: p.status,
        isPublic: p.isPublic,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        owner: p.owner,
        memberCount: p.members.length,
        members: p.members,
        taskStats: {
          total: totalTasks,
          completed: completedTasks,
          progressPercent,
        },
      };
    });

    return res.json(formatted);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve projects.' });
  }
});

// Single Project Detail
router.get('/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        owner: { select: { id: true, username: true, fullName: true, headline: true } },
        members: {
          include: {
            user: { select: { id: true, username: true, fullName: true, headline: true, role: true } },
          },
        },
        tasks: {
          include: {
            assignee: { select: { id: true, username: true, fullName: true } },
            creator: { select: { id: true, username: true, fullName: true } },
          },
          orderBy: { position: 'asc' },
        },
      },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    return res.json(project);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve project details.' });
  }
});

// Create Project
router.post('/', authenticate, validateRequest(createProjectSchema), async (req: AuthenticatedRequest, res) => {
  try {
    const { title, description, objectives, repoUrl, demoUrl, isPublic } = req.body;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) + '-' + Math.random().toString(36).substring(2, 6);

    const project = await prisma.project.create({
      data: {
        title,
        slug,
        description,
        objectives,
        repoUrl: repoUrl || null,
        demoUrl: demoUrl || null,
        isPublic: isPublic !== undefined ? isPublic : true,
        ownerId: req.user!.id,
        members: {
          create: {
            userId: req.user!.id,
            role: 'LEAD',
          },
        },
      },
    });

    return res.status(201).json(project);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create project.' });
  }
});

// Create Task
router.post('/:id/tasks', authenticate, validateRequest(createTaskSchema), async (req: AuthenticatedRequest, res) => {
  try {
    const { title, description, status, priority, deadline, assigneeId } = req.body;
    const projectId = req.params.id;

    // Count existing tasks for position
    const count = await prisma.task.count({ where: { projectId } });

    const task = await prisma.task.create({
      data: {
        projectId,
        title,
        description,
        status: status || 'TODO',
        priority: priority || 'MEDIUM',
        deadline: deadline ? new Date(deadline) : null,
        assigneeId: assigneeId || null,
        createdById: req.user!.id,
        position: count,
      },
      include: {
        assignee: { select: { id: true, username: true, fullName: true } },
      },
    });

    return res.status(201).json(task);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create task.' });
  }
});

// Update Task (status, priority, position, assignee)
router.patch('/:id/tasks/:taskId', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { status, priority, title, description, deadline, assigneeId, position } = req.body;

    const task = await prisma.task.update({
      where: { id: req.params.taskId },
      data: {
        ...(status && { status }),
        ...(priority && { priority }),
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(deadline !== undefined && { deadline: deadline ? new Date(deadline) : null }),
        ...(assigneeId !== undefined && { assigneeId: assigneeId || null }),
        ...(position !== undefined && { position }),
      },
      include: {
        assignee: { select: { id: true, username: true, fullName: true } },
      },
    });

    return res.json(task);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update task.' });
  }
});

// User Confirmation Endpoint for HubAgent Proposed Tasks
router.post('/:id/apply-ai-tasks', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { tasks } = req.body as {
      tasks: { title: string; description?: string; priority: string }[];
    };

    if (!Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ error: 'No tasks provided for confirmation.' });
    }

    const projectId = req.params.id;
    const currentCount = await prisma.task.count({ where: { projectId } });

    const createdTasks = await Promise.all(
      tasks.map((t, idx) =>
        prisma.task.create({
          data: {
            projectId,
            title: t.title,
            description: t.description || 'Generated by HubAgent Project Assistant with user confirmation.',
            status: 'TODO',
            priority: t.priority || 'MEDIUM',
            position: currentCount + idx,
            createdById: req.user!.id,
            assigneeId: req.user!.id,
          },
        })
      )
    );

    return res.json({
      success: true,
      appliedCount: createdTasks.length,
      tasks: createdTasks,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to apply proposed AI tasks.' });
  }
});

export default router;


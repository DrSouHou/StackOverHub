import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';

const router = Router();
const prisma = new PrismaClient();

// Update current user's profile
router.patch('/me', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { fullName, username, headline, bio, githubUrl, linkedinUrl, avatarUrl } = req.body;
    const data: any = {};
    if (typeof fullName === 'string' && fullName.trim().length >= 2) data.fullName = fullName.trim().slice(0, 80);
    if (typeof username === 'string' && username.trim().length >= 3) {
      data.username = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    }
    if (headline !== undefined) data.headline = String(headline || '').trim().slice(0, 120) || null;
    if (bio !== undefined) data.bio = String(bio || '').trim().slice(0, 600) || null;
    if (githubUrl !== undefined) data.githubUrl = String(githubUrl || '').trim().slice(0, 200) || null;
    if (linkedinUrl !== undefined) data.linkedinUrl = String(linkedinUrl || '').trim().slice(0, 200) || null;
    if (avatarUrl !== undefined) data.avatarUrl = String(avatarUrl || '').trim().slice(0, 300) || null;

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data,
      include: { role: true },
    });

    return res.json({
      user: {
        id: updated.id,
        email: updated.email,
        username: updated.username,
        fullName: updated.fullName,
        role: updated.role.name,
        avatarUrl: updated.avatarUrl || undefined,
        headline: updated.headline || undefined,
        bio: updated.bio || undefined,
        githubUrl: updated.githubUrl || undefined,
        linkedinUrl: updated.linkedinUrl || undefined,
        reputation: updated.reputation,
      },
    });
  } catch (error: any) {
    return res.status(400).json({ error: error?.code === 'P2002' ? 'Username already taken.' : 'Failed to update profile.' });
  }
});

// Public Developer Profile / Portfolio
router.get('/:username/profile', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { username: req.params.username },
      include: {
        role: true,
        userSkills: {
          include: { skill: true },
          orderBy: { progress: 'desc' },
        },
        certificates: {
          where: { status: 'VALID' },
          include: { skill: true, course: { select: { id: true, title: true, domain: true } } },
          orderBy: { issueDate: 'desc' },
        },
        ownedProjects: {
          where: { isPublic: true },
          include: { tasks: { select: { id: true, status: true } } },
          orderBy: { updatedAt: 'desc' },
        },
        posts: {
          include: {
            votes: true,
            comments: { select: { id: true, isAcceptedSolution: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        comments: {
          where: { isAcceptedSolution: true },
          select: { id: true },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'Developer profile not found.' });
    }

    return res.json({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role.name,
      headline: user.headline,
      bio: user.bio,
      githubUrl: user.githubUrl,
      linkedinUrl: user.linkedinUrl,
      reputation: user.reputation,
      createdAt: user.createdAt,
      stats: {
        postsCount: user.posts.length,
        acceptedAnswersCount: user.comments.length,
        projectsCount: user.ownedProjects.length,
        certificatesCount: user.certificates.length,
      },
      skills: user.userSkills.map((us) => ({
        id: us.id,
        name: us.skill.name,
        domain: us.skill.domain,
        level: us.skill.level,
        status: us.status,
        progress: us.progress,
        verifiedAt: us.verifiedAt,
      })),
      certificates: user.certificates.map((c) => ({
        id: c.id,
        certificateNumber: c.certificateNumber,
        skillName: c.skill.name,
        domain: c.skill.domain,
        criteriaLevel: c.criteriaLevel,
        issueDate: c.issueDate,
        verificationHash: c.verificationHash,
        courseTitle: c.course?.title,
      })),
      projects: user.ownedProjects.map((p) => {
        const total = p.tasks.length;
        const done = p.tasks.filter((t) => t.status === 'DONE').length;
        return {
          id: p.id,
          title: p.title,
          description: p.description,
          status: p.status,
          repoUrl: p.repoUrl,
          progressPercent: total > 0 ? Math.round((done / total) * 100) : 0,
        };
      }),
      posts: user.posts.map((p) => ({
        id: p.id,
        title: p.title,
        type: p.type,
        category: p.category,
        views: p.views,
        voteScore: p.votes.reduce((acc, v) => acc + v.value, 0),
        commentCount: p.comments.length,
        hasAcceptedSolution: p.comments.some((c) => c.isAcceptedSolution),
        createdAt: p.createdAt,
      })),
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    return res.status(500).json({ error: 'Failed to load public profile.' });
  }
});

export default router;

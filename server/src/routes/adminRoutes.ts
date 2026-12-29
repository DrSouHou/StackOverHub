import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';

const router = Router();
const prisma = new PrismaClient();

// Get platform admin overview metrics
router.get('/stats', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const [userCount, postCount, projectCount, courseCount, certificateCount, reportCount] = await Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.project.count(),
      prisma.course.count(),
      prisma.certificate.count(),
      prisma.report.count({ where: { status: 'PENDING' } }),
    ]);

    const rolesCount = await prisma.user.groupBy({
      by: ['roleId'],
      _count: { id: true },
    });

    const roles = await prisma.role.findMany();
    const roleMap = Object.fromEntries(roles.map(r => [r.id, r.name]));

    const usersByRole = rolesCount.map(rc => ({
      role: roleMap[rc.roleId] || 'UNKNOWN',
      count: rc._count.id,
    }));

    return res.json({
      metrics: {
        totalUsers: userCount,
        totalPosts: postCount,
        totalProjects: projectCount,
        totalCourses: courseCount,
        totalCertificates: certificateCount,
        pendingReports: reportCount,
      },
      usersByRole,
      systemHealth: {
        apiStatus: 'HEALTHY',
        databaseStatus: 'CONNECTED (SQLite / Prisma ORM)',
        memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        uptimeSeconds: Math.round(process.uptime()),
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch platform metrics.' });
  }
});

// List all users
router.get('/users', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      include: {
        role: true,
        _count: {
          select: {
            posts: true,
            certificates: true,
            ownedProjects: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(
      users.map(u => ({
        id: u.id,
        email: u.email,
        username: u.username,
        fullName: u.fullName,
        role: u.role.name,
        roleId: u.roleId,
        reputation: u.reputation,
        createdAt: u.createdAt,
        counts: u._count,
      }))
    );
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch users list.' });
  }
});

// Change user role
router.patch('/users/:id/role', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const { roleName } = req.body;
    const roleRecord = await prisma.role.findUnique({
      where: { name: roleName },
    });

    if (!roleRecord) {
      return res.status(400).json({ error: 'Invalid role specified.' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.params.id },
      data: { roleId: roleRecord.id },
      include: { role: true },
    });

    return res.json({
      success: true,
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        role: updatedUser.role.name,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update user role.' });
  }
});

// List system audit logs derived from real DB records
router.get('/audit-logs', authenticate, requireRole('ADMIN'), async (_req, res) => {
  try {
    const [recentUsers, recentCerts, recentReports, recentPosts] = await Promise.all([
      prisma.user.findMany({ include: { role: true }, orderBy: { createdAt: 'desc' }, take: 5 }),
      prisma.certificate.findMany({
        include: { user: { select: { fullName: true } }, skill: { select: { name: true } } },
        orderBy: { issueDate: 'desc' },
        take: 5,
      }),
      prisma.report.findMany({
        include: { reporter: { select: { fullName: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),
      prisma.post.findMany({
        include: { author: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    const logs = [
      ...recentCerts.map((c) => ({
        id: `cert-${c.id}`,
        action: 'CERTIFICATE_ISSUANCE',
        actor: 'Certification Board',
        target: `${c.certificateNumber} (${c.skill.name}) -> ${c.user.fullName}`,
        timestamp: c.issueDate.toISOString(),
        severity: 'NOTICE',
      })),
      ...recentReports.map((r) => ({
        id: `rep-${r.id}`,
        action: r.status === 'PENDING' ? 'REPORT_FILED' : 'CONTENT_MODERATION',
        actor: r.reporter.fullName,
        target: `${r.targetType} flagged for ${r.reason} [${r.status}]`,
        timestamp: r.updatedAt.toISOString(),
        severity: r.status === 'PENDING' ? 'WARN' : 'INFO',
      })),
      ...recentUsers.map((u) => ({
        id: `usr-${u.id}`,
        action: 'USER_REGISTERED',
        actor: u.fullName,
        target: `@${u.username} assigned role ${u.role.name}`,
        timestamp: u.createdAt.toISOString(),
        severity: 'INFO',
      })),
      ...recentPosts.map((p) => ({
        id: `post-${p.id}`,
        action: 'POST_PUBLISHED',
        actor: p.author.fullName,
        target: `[${p.type}] ${p.title.slice(0, 60)}`,
        timestamp: p.createdAt.toISOString(),
        severity: 'INFO',
      })),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 20);

    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve audit logs.' });
  }
});

export default router;


import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { AuthenticatedRequest } from '../types';

const router = Router();
const prisma = new PrismaClient();

// List reported queue (Moderator & Admin only)
router.get('/queue', authenticate, requireRole('MODERATOR', 'ADMIN'), async (req, res) => {
  try {
    const reports = await prisma.report.findMany({
      include: {
        reporter: {
          select: { id: true, username: true, fullName: true, reputation: true },
        },
        resolver: {
          select: { id: true, username: true, fullName: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Enrich with target preview data
    const enriched = await Promise.all(
      reports.map(async r => {
        let targetSummary = 'Unknown target';
        if (r.targetType === 'POST') {
          const post = await prisma.post.findUnique({ where: { id: r.targetId }, select: { title: true, content: true } });
          targetSummary = post ? `Post: "${post.title}"` : 'Deleted Post';
        } else if (r.targetType === 'COMMENT') {
          const comment = await prisma.comment.findUnique({ where: { id: r.targetId }, select: { content: true } });
          targetSummary = comment ? `Comment: "${comment.content.slice(0, 60)}..."` : 'Deleted Comment';
        }
        return {
          ...r,
          targetSummary,
        };
      })
    );

    return res.json(enriched);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch moderation queue.' });
  }
});

// File report
router.post('/report', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { targetType, targetId, reason, details } = req.body;

    const report = await prisma.report.create({
      data: {
        reporterId: req.user!.id,
        targetType,
        targetId,
        reason,
        details,
        status: 'PENDING',
      },
    });

    return res.status(201).json(report);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to submit report.' });
  }
});

// Resolve moderation report action
router.post('/action', authenticate, requireRole('MODERATOR', 'ADMIN'), async (req: AuthenticatedRequest, res) => {
  try {
    const { reportId, action, resolutionNotes } = req.body; // action: 'DISMISS' | 'WARN_AUTHOR' | 'DELETE_CONTENT'

    const report = await prisma.report.findUnique({ where: { id: reportId } });
    if (!report) {
      return res.status(404).json({ error: 'Report not found.' });
    }

    if (action === 'DELETE_CONTENT') {
      if (report.targetType === 'POST') {
        await prisma.post.deleteMany({ where: { id: report.targetId } });
      } else if (report.targetType === 'COMMENT') {
        await prisma.comment.deleteMany({ where: { id: report.targetId } });
      }
    }

    const updated = await prisma.report.update({
      where: { id: reportId },
      data: {
        status: action === 'DISMISS' ? 'DISMISSED' : 'RESOLVED',
        actionTaken: action,
        resolvedById: req.user!.id,
        resolvedAt: new Date(),
        details: resolutionNotes ? `${report.details || ''} | Mod Note: ${resolutionNotes}` : report.details,
      },
    });

    return res.json({ success: true, report: updated });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to execute moderation action.' });
  }
});

export default router;


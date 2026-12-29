import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { optionalAuthenticate } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';

const router = Router();
const prisma = new PrismaClient();

// List user certificates
router.get('/', optionalAuthenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user ? req.user.id : (req.query.userId as string);

    if (!userId) {
      // Return public showcase certificates
      const certificates = await prisma.certificate.findMany({
        where: { status: 'VALID' },
        include: {
          user: { select: { id: true, username: true, fullName: true, avatarUrl: true } },
          skill: true,
          course: { select: { id: true, title: true, domain: true } },
        },
        take: 10,
        orderBy: { issueDate: 'desc' },
      });
      return res.json(certificates);
    }

    const certificates = await prisma.certificate.findMany({
      where: { userId },
      include: {
        user: { select: { id: true, username: true, fullName: true, avatarUrl: true } },
        skill: true,
        course: { select: { id: true, title: true, domain: true } },
      },
      orderBy: { issueDate: 'desc' },
    });

    return res.json(certificates);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve certificates.' });
  }
});

// Public Verification Endpoint
router.get('/verify/:identifier', async (req, res) => {
  try {
    const identifier = req.params.identifier;

    // Search by certificateNumber or verificationHash or ID
    const certificate = await prisma.certificate.findFirst({
      where: {
        OR: [
          { certificateNumber: identifier },
          { verificationHash: identifier },
          { id: identifier },
        ],
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarUrl: true,
            headline: true,
          },
        },
        skill: true,
        course: {
          select: {
            id: true,
            title: true,
            domain: true,
            instructor: { select: { fullName: true } },
          },
        },
      },
    });

    if (!certificate) {
      return res.status(404).json({
        verified: false,
        error: 'Certificate not found or unverified identifier.',
      });
    }

    return res.json({
      verified: certificate.status === 'VALID',
      certificate: {
        id: certificate.id,
        certificateNumber: certificate.certificateNumber,
        learnerName: certificate.user.fullName,
        learnerUsername: certificate.user.username,
        skillName: certificate.skill.name,
        skillDomain: certificate.skill.domain,
        skillDescription: certificate.skill.description,
        courseTitle: certificate.course?.title || 'Comprehensive Skill Track',
        issueDate: certificate.issueDate,
        criteriaLevel: certificate.criteriaLevel,
        verificationHash: certificate.verificationHash,
        status: certificate.status,
        authority: 'StackOverHub Academic & Technical Certification Board',
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Certificate verification failed.' });
  }
});

export default router;


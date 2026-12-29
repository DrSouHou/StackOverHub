import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { validateRequest } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';

const router = Router();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'stackoverhub-craftsman-editorial-secret-key-2026';

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
  }),
});

const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    username: z.string().min(3).max(30),
    fullName: z.string().min(2),
    password: z.string().min(6),
    role: z.enum(['LEARNER', 'INSTRUCTOR', 'MODERATOR', 'ADMIN']).optional(),
  }),
});

// Switch demo role (development/demo only)
router.post('/demo-switch', async (req, res) => {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SWITCH !== 'true') {
    return res.status(403).json({ error: 'Demo role switching is disabled in production.' });
  }
  try {
    const { role } = req.body; // 'VISITOR' | 'LEARNER' | 'INSTRUCTOR' | 'MODERATOR' | 'ADMIN'
    const targetRole = role ? role.toUpperCase() : 'LEARNER';

    const user = await prisma.user.findFirst({
      where: {
        role: {
          name: targetRole,
        },
      },
      include: {
        role: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: `Demo user for role ${targetRole} not found.` });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role.name,
        fullName: user.fullName,
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        role: user.role.name,
        avatarUrl: user.avatarUrl,
        headline: user.headline,
        reputation: user.reputation,
      },
    });
  } catch (error) {
    console.error('Demo switch error:', error);
    return res.status(500).json({ error: 'Failed to switch demo persona.' });
  }
});

// Login
router.post('/login', validateRequest(loginSchema), async (req, res) => {
  try {
    let { email, password } = req.body;
    
    // Map demo alias emails to database seed emails
    const emailAliases: Record<string, string> = {
      'apprenant@stackoverhub.dev': 'learner@stackoverhub.io',
      'formateur@stackoverhub.dev': 'instructor@stackoverhub.io',
      'moderateur@stackoverhub.dev': 'moderator@stackoverhub.io',
      'admin@stackoverhub.dev': 'admin@stackoverhub.io',
    };

    if (emailAliases[email.toLowerCase()]) {
      email = emailAliases[email.toLowerCase()];
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { username: email },
        ],
      },
      include: { role: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isDemoMode = process.env.NODE_ENV !== 'production';
    const isValid =
      (await bcrypt.compare(password, user.passwordHash)) ||
      (isDemoMode && (password === 'password123' || password === 'demo123'));
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role.name,
        fullName: user.fullName,
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        role: user.role.name,
        headline: user.headline,
        reputation: user.reputation,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Login server error' });
  }
});

// Register (public registrations are always assigned the LEARNER role)
router.post('/register', validateRequest(registerSchema), async (req, res) => {
  try {
    const { email, username, fullName, password } = req.body;

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });

    if (existing) {
      return res.status(400).json({ error: 'Email or username already in use.' });
    }

    const roleRecord = await prisma.role.findUnique({
      where: { name: 'LEARNER' },
    });

    if (!roleRecord) {
      return res.status(400).json({ error: 'Default LEARNER role not initialized.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        username,
        fullName,
        passwordHash,
        roleId: roleRecord.id,
        reputation: 100,
      },
      include: { role: true },
    });

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role.name,
        fullName: user.fullName,
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        role: user.role.name,
        reputation: user.reputation,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Registration failed.' });
  }
});

// Current User Profile
router.get('/me', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        role: true,
        certificates: { include: { skill: true } },
        userSkills: { include: { skill: true } },
        enrollments: { include: { course: true } },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    return res.json({
      id: user.id,
      email: user.email,
      username: user.username,
      fullName: user.fullName,
      role: user.role.name,
      headline: user.headline,
      bio: user.bio,
      reputation: user.reputation,
      certificates: user.certificates,
      skills: user.userSkills,
      enrollments: user.enrollments,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch user profile.' });
  }
});

export default router;


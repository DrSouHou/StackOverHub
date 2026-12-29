import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authenticate, optionalAuthenticate } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { AuthenticatedRequest } from '../types';

const router = Router();
const prisma = new PrismaClient();

const createPostSchema = z.object({
  body: z.object({
    title: z.string().min(5).max(250),
    content: z.string().min(10),
    category: z.string().min(2),
    tags: z.string(),
    type: z.enum(['QUESTION', 'SOLUTION', 'DISCUSSION']).default('QUESTION'),
    communityId: z.string().optional(),
  }),
});

const createCommentSchema = z.object({
  body: z.object({
    content: z.string().min(2),
    parentId: z.string().optional().nullable(),
  }),
});

// List posts
router.get('/', optionalAuthenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { category, type, search, tag } = req.query;

    const whereClause: any = {};

    if (category && category !== 'ALL') {
      whereClause.category = String(category);
    }
    if (type && type !== 'ALL') {
      whereClause.type = String(type);
    }
    if (tag) {
      whereClause.tags = { contains: String(tag) };
    }
    if (search) {
      whereClause.OR = [
        { title: { contains: String(search) } },
        { content: { contains: String(search) } },
        { tags: { contains: String(search) } },
      ];
    }

    const posts = await prisma.post.findMany({
      where: whereClause,
      include: {
        author: {
          select: { id: true, username: true, fullName: true, avatarUrl: true, reputation: true, role: { select: { name: true } } },
        },
        comments: {
          select: { id: true, isAcceptedSolution: true },
        },
        votes: true,
      },
      orderBy: [
        { isPinned: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    const formatted = posts.map(post => {
      const voteScore = post.votes.reduce((acc, v) => acc + v.value, 0);
      const userVote = req.user ? post.votes.find(v => v.userId === req.user?.id)?.value || 0 : 0;
      const hasAcceptedSolution = post.comments.some(c => c.isAcceptedSolution);

      return {
        id: post.id,
        title: post.title,
        slug: post.slug,
        content: post.content,
        type: post.type,
        status: post.status,
        category: post.category,
        tags: post.tags ? post.tags.split(',').map(t => t.trim()) : [],
        views: post.views,
        isPinned: post.isPinned,
        createdAt: post.createdAt,
        author: post.author,
        voteScore,
        userVote,
        commentCount: post.comments.length,
        hasAcceptedSolution,
      };
    });

    return res.json(formatted);
  } catch (error) {
    console.error('Fetch posts error:', error);
    return res.status(500).json({ error: 'Failed to retrieve posts.' });
  }
});

// Single Post Detail (recursive Reddit-style comment tree)
router.get('/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const post = await prisma.post.findUnique({
      where: { id: req.params.id },
      include: {
        author: {
          select: { id: true, username: true, fullName: true, avatarUrl: true, reputation: true, headline: true, role: { select: { name: true } } },
        },
        votes: true,
        comments: {
          include: {
            author: {
              select: { id: true, username: true, fullName: true, avatarUrl: true, reputation: true, role: { select: { name: true } } },
            },
            votes: true,
          },
          orderBy: [
            { isAcceptedSolution: 'desc' },
            { createdAt: 'asc' },
          ],
        },
      },
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // Increment view count asynchronously
    await prisma.post.update({
      where: { id: post.id },
      data: { views: { increment: 1 } },
    });

    const voteScore = post.votes.reduce((acc, v) => acc + v.value, 0);
    const userVote = req.user ? post.votes.find(v => v.userId === req.user?.id)?.value || 0 : 0;

    // Build arbitrarily deep comment tree
    const byId = new Map<string, any>();
    for (const c of post.comments) {
      byId.set(c.id, {
        id: c.id,
        content: c.content,
        isAcceptedSolution: c.isAcceptedSolution,
        createdAt: c.createdAt,
        parentId: c.parentId,
        author: c.author,
        voteScore: c.votes.reduce((acc, v) => acc + v.value, 0),
        userVote: req.user ? c.votes.find(v => v.userId === req.user?.id)?.value || 0 : 0,
        replies: [],
      });
    }
    const formattedComments: any[] = [];
    for (const c of byId.values()) {
      if (c.parentId && byId.has(c.parentId)) {
        byId.get(c.parentId).replies.push(c);
      } else {
        formattedComments.push(c);
      }
    }

    return res.json({
      id: post.id,
      title: post.title,
      slug: post.slug,
      content: post.content,
      type: post.type,
      status: post.status,
      category: post.category,
      tags: post.tags ? post.tags.split(',').map(t => t.trim()) : [],
      views: post.views + 1,
      isPinned: post.isPinned,
      createdAt: post.createdAt,
      author: post.author,
      voteScore,
      userVote,
      commentCount: post.comments.length,
      hasAcceptedSolution: post.comments.some(c => c.isAcceptedSolution),
      comments: formattedComments,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve post details.' });
  }
});

// Delete Post (Admin, Moderator, or Author)
router.delete('/:id', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const post = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const canDelete =
      req.user!.role === 'ADMIN' ||
      req.user!.role === 'MODERATOR' ||
      post.authorId === req.user!.id;
    if (!canDelete) {
      return res.status(403).json({ error: 'Not authorized to delete this discussion.' });
    }
    await prisma.vote.deleteMany({ where: { postId: post.id } });
    await prisma.comment.deleteMany({ where: { postId: post.id } });
    await prisma.post.delete({ where: { id: post.id } });
    return res.json({ success: true });
  } catch (error) {
    console.error('Delete post error:', error);
    return res.status(500).json({ error: 'Failed to delete discussion.' });
  }
});

// Delete Comment & its descendant replies (Admin, Moderator, or Author)
router.delete('/:id/comments/:commentId', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const comment = await prisma.comment.findUnique({ where: { id: req.params.commentId } });
    if (!comment || comment.postId !== req.params.id) {
      return res.status(404).json({ error: 'Comment not found.' });
    }
    const canDelete =
      req.user!.role === 'ADMIN' ||
      req.user!.role === 'MODERATOR' ||
      comment.authorId === req.user!.id;
    if (!canDelete) {
      return res.status(403).json({ error: 'Not authorized to delete this comment.' });
    }

    // Collect all descendant comment IDs
    const allInPost = await prisma.comment.findMany({
      where: { postId: req.params.id },
      select: { id: true, parentId: true },
    });
    const toDelete = new Set<string>([comment.id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const c of allInPost) {
        if (c.parentId && toDelete.has(c.parentId) && !toDelete.has(c.id)) {
          toDelete.add(c.id);
          changed = true;
        }
      }
    }
    const ids = Array.from(toDelete);
    await prisma.vote.deleteMany({ where: { commentId: { in: ids } } });
    await prisma.comment.deleteMany({ where: { id: { in: ids } } });
    return res.json({ success: true, deletedCount: ids.length });
  } catch (error) {
    console.error('Delete comment error:', error);
    return res.status(500).json({ error: 'Failed to delete comment.' });
  }
});

// Create Post
router.post('/', authenticate, validateRequest(createPostSchema), async (req: AuthenticatedRequest, res) => {
  try {
    const { title, content, category, tags, type, communityId } = req.body;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80) + '-' + Math.random().toString(36).substring(2, 6);

    const post = await prisma.post.create({
      data: {
        title,
        slug,
        content,
        category,
        tags,
        type,
        communityId: communityId || null,
        authorId: req.user!.id,
      },
      include: {
        author: {
          select: { id: true, username: true, fullName: true, role: { select: { name: true } } },
        },
      },
    });

    return res.status(201).json(post);
  } catch (error) {
    console.error('Create post error:', error);
    return res.status(500).json({ error: 'Failed to create post.' });
  }
});

// Add comment or answer
router.post('/:id/comments', authenticate, validateRequest(createCommentSchema), async (req: AuthenticatedRequest, res) => {
  try {
    const { content, parentId } = req.body;
    const postId = req.params.id;

    const comment = await prisma.comment.create({
      data: {
        content,
        postId,
        authorId: req.user!.id,
        parentId: parentId || null,
      },
      include: {
        author: {
          select: { id: true, username: true, fullName: true, role: { select: { name: true } } },
        },
      },
    });

    // Award reputation point
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { reputation: { increment: 5 } },
    });

    return res.status(201).json(comment);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create comment.' });
  }
});

// Vote on Post or Comment
router.post('/:id/vote', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { value, commentId } = req.body; // value: 1 or -1
    const userId = req.user!.id;
    const postId = commentId ? null : req.params.id;

    if (value !== 1 && value !== -1 && value !== 0) {
      return res.status(400).json({ error: 'Invalid vote value' });
    }

    if (commentId) {
      if (value === 0) {
        await prisma.vote.deleteMany({ where: { userId, commentId } });
        return res.json({ success: true, vote: 0 });
      }
      await prisma.vote.upsert({
        where: { userId_commentId: { userId, commentId } },
        update: { value },
        create: { userId, commentId, value },
      });
    } else {
      if (value === 0) {
        await prisma.vote.deleteMany({ where: { userId, postId: req.params.id } });
        return res.json({ success: true, vote: 0 });
      }
      await prisma.vote.upsert({
        where: { userId_postId: { userId, postId: req.params.id } },
        update: { value },
        create: { userId, postId: req.params.id, value },
      });
    }

    return res.json({ success: true, vote: value });
  } catch (error) {
    console.error('Vote error:', error);
    return res.status(500).json({ error: 'Failed to record vote.' });
  }
});

// Accept Solution
router.post('/:id/accept-solution', authenticate, async (req: AuthenticatedRequest, res) => {
  try {
    const { commentId } = req.body;
    const post = await prisma.post.findUnique({
      where: { id: req.params.id },
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // Only post author or instructor/admin can accept solution
    if (post.authorId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'INSTRUCTOR') {
      return res.status(403).json({ error: 'Only the question author can accept a solution.' });
    }

    // Clear previous accepted solutions for this post
    await prisma.comment.updateMany({
      where: { postId: post.id },
      data: { isAcceptedSolution: false },
    });

    // Mark current comment as accepted
    const comment = await prisma.comment.update({
      where: { id: commentId },
      data: { isAcceptedSolution: true },
      include: { author: true },
    });

    // Mark post status as RESOLVED
    await prisma.post.update({
      where: { id: post.id },
      data: { status: 'RESOLVED' },
    });

    // Award reputation to answer author
    await prisma.user.update({
      where: { id: comment.authorId },
      data: { reputation: { increment: 15 } },
    });

    return res.json({ success: true, comment });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to accept solution.' });
  }
});

export default router;


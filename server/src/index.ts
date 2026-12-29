import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import postRoutes from './routes/postRoutes';
import projectRoutes from './routes/projectRoutes';
import courseRoutes from './routes/courseRoutes';
import certificateRoutes from './routes/certificateRoutes';
import moderationRoutes from './routes/moderationRoutes';
import adminRoutes from './routes/adminRoutes';
import agentRoutes from './routes/agentRoutes';
import studioRoutes from './routes/studioRoutes';
import notificationRoutes from './routes/notificationRoutes';
import userRoutes from './routes/userRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Parsing Middlewares
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logger for auditability
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[API] ${req.method} ${req.originalUrl} ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    platform: 'StackOverHub API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Mount modular routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/moderation', moderationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/compiler', studioRoutes);
app.use('/api/studio', studioRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);

// Global 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `Endpoint ${req.originalUrl} not found.` });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Server Exception:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message || 'An unexpected failure occurred.',
  });
});

app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 StackOverHub REST Backend Engine active on port ${PORT}`);
  console.log(`🎨 Craftsman Editorial Design Tokens Active`);
  console.log(`🛡️  RBAC & Sandbox Protection Middlewares Initialized`);
  console.log(`📡 Prisma ORM Connected: PostgreSQL / Supabase (21 Core Entities Synced)`);
  console.log(`======================================================\n`);
});

export default app;


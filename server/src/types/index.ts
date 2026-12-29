import { Request } from 'express';

export type UserRole = 'VISITOR' | 'LEARNER' | 'INSTRUCTOR' | 'MODERATOR' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  fullName: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}


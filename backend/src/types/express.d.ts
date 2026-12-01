import type { Permission } from "../config/permissions";
declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string; sessionId: string; email: string; fullName: string; roles: string[]; permissions: Permission[] };
    }
  }
}
export {};

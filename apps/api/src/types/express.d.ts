declare global {
  namespace Express {
    interface Request {
      context: {
        tenantId?: string;
        tenantCode?: string;
        userId?: string;
        userEmail?: string;
        roles?: string[];
        permissions?: string[];
        requestId: string;
      };
    }
  }
}

export {};

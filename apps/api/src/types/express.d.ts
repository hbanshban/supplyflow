declare global {
  namespace Express {
    interface Request {
      context: {
        tenantId?: string;
        tenantCode?: string;
        userId?: string;
        requestId: string;
      };
    }
  }
}

export {};

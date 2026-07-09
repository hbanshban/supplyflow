declare global {
  namespace Express {
    interface Request {
      context: {
        tenantId?: string;
        userId?: string;
        requestId: string;
      };
    }
  }
}

export {};

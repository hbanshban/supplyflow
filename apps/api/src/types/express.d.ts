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
        /** How the caller passed the /api/v1/cai/* gate. Never contains the token. */
        caiAuthMode?: "local-demo-bypass" | "token" | "token-not-required";
      };
    }
  }
}

export {};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api/v1";
const ACTIVE_TENANT_CODE = process.env.NEXT_PUBLIC_TENANT_CODE ?? "matos";
const TOKEN_KEY = "supplyflow.admin.token";
const SESSION_KEY = "supplyflow.admin.session";

export type AdminSession = {
  token: string;
  user: {
    id: string;
    email: string;
    fullName: string;
  };
  roles: Array<{ id: string; name: string; slug: string }>;
  permissions: string[];
};

export function getAuthToken() {
  if (typeof window === "undefined") {
    return undefined;
  }

  return window.localStorage.getItem(TOKEN_KEY) ?? undefined;
}

export function getAdminSession(): AdminSession | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) {
    return undefined;
  }

  try {
    return JSON.parse(raw) as AdminSession;
  } catch {
    return undefined;
  }
}

export function saveAdminSession(session: AdminSession) {
  window.localStorage.setItem(TOKEN_KEY, session.token);
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearAdminSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(SESSION_KEY);
}

export function authHeaders(): HeadersInit {
  const token = getAuthToken();
  return token ? { authorization: `Bearer ${token}` } : {};
}

export async function loginAdmin(email: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/auth/login?tenant=${encodeURIComponent(ACTIVE_TENANT_CODE)}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-tenant-code": ACTIVE_TENANT_CODE
    },
    body: JSON.stringify({ email, password, tenantCode: ACTIVE_TENANT_CODE })
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: AdminSession;
    error?: { message?: string };
  };

  if (!response.ok || !payload.data) {
    throw new Error(payload.error?.message ?? "Connexion impossible.");
  }

  saveAdminSession(payload.data);
  return payload.data;
}

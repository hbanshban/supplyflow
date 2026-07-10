import crypto from "node:crypto";

export type AuthTokenPayload = {
  userId: string;
  tenantId: string;
  email: string;
  exp: number;
};

const localSecret = "supplyflow-local-dev-secret-change-me";

function secret() {
  return process.env.SUPPLYFLOW_AUTH_SECRET || process.env.JWT_SECRET || localSecret;
}

function base64url(input: Buffer | string) {
  return Buffer.from(input)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function signPart(value: string) {
  return base64url(crypto.createHmac("sha256", secret()).update(value).digest());
}

export function signAuthToken(payload: Omit<AuthTokenPayload, "exp">, ttlSeconds = 8 * 60 * 60) {
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64url(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds
    })
  );
  const unsigned = `${header}.${body}`;
  return `${unsigned}.${signPart(unsigned)}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  const [header, body, signature] = token.split(".");
  if (!header || !body || !signature) {
    return null;
  }

  const unsigned = `${header}.${body}`;
  if (signature !== signPart(unsigned)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body.replaceAll("-", "+").replaceAll("_", "/"), "base64").toString("utf8")) as
      | AuthTokenPayload
      | undefined;
    if (!payload?.userId || !payload.tenantId || !payload.email || !payload.exp) {
      return null;
    }

    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

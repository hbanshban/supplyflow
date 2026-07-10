/**
 * Server-side admin proxy for the CAI sales assistant.
 *
 * WHY THIS EXISTS: `/api/v1/cai/*` requires a service token. A browser must never
 * hold that token, so the admin page calls this same-origin route instead and the
 * token is attached here, on the server. `CAI_TOOLS_SERVICE_TOKEN` is deliberately
 * NOT prefixed with `NEXT_PUBLIC_`, so Next.js cannot inline it into client JS.
 *
 * This route only forwards a draft-quotation request. It cannot issue invoices,
 * move stock, or send anything — those paths do not exist on the CAI surface.
 *
 * The AI assistant is an optional add-on: when it is hidden (the default), this
 * route does not exist either (404), matching `/admin/assistant-ia`.
 */
import { showAiAssistantInAdmin } from "@/config/features";

export const dynamic = "force-dynamic";

/**
 * NOTE: Next.js loads env files from `apps/web/`, NOT from the monorepo root.
 * Set SUPPLYFLOW_API_BASE_URL in `apps/web/.env.local` (gitignored) — otherwise
 * this silently falls back to :4000 and may reach a different API instance.
 */
const API_BASE =
  process.env.SUPPLYFLOW_API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:4000/api/v1";
const TENANT_CODE = process.env.NEXT_PUBLIC_TENANT_CODE ?? "matos";

export async function POST(request: Request) {
  // Optional add-on disabled: behave as if the endpoint did not exist.
  if (!showAiAssistantInAdmin) {
    return new Response("Not Found", { status: 404 });
  }

  let text = "";
  try {
    const body = (await request.json()) as { text?: unknown };
    text = typeof body.text === "string" ? body.text.trim() : "";
  } catch {
    return Response.json(
      { error: { code: "VALIDATION_ERROR", message: "Corps de requête invalide." } },
      { status: 400 },
    );
  }

  if (!text) {
    return Response.json(
      { error: { code: "VALIDATION_ERROR", message: "Le texte de la demande est requis." } },
      { status: 400 },
    );
  }

  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-tenant-code": TENANT_CODE,
  };
  // Server-only. Absent in a local-demo-bypass setup — that is fine.
  const token = process.env.CAI_TOOLS_SERVICE_TOKEN?.trim();
  if (token) headers.authorization = `Bearer ${token}`;

  try {
    const upstream = await fetch(`${API_BASE}/cai/sales-assistant/draft-quotation`, {
      method: "POST",
      cache: "no-store",
      headers,
      body: JSON.stringify({ tenantCode: TENANT_CODE, text, source: "admin" }),
    });

    const payload = await upstream.json().catch(() => ({}));
    return Response.json(payload, { status: upstream.status });
  } catch {
    return Response.json(
      {
        error: {
          code: "api_unreachable",
          message: "API SupplyFlow injoignable. Démarrez l'API et la base de données locale.",
        },
      },
      { status: 503 },
    );
  }
}

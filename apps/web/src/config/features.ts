import { company } from "./branding";

/**
 * Admin UI feature visibility.
 *
 * The AI assistant ("Assistant IA commercial") is an OPTIONAL add-on package. It is
 * hidden by default so the classic MATOS application is what a client sees:
 *
 *   - the sidebar entry is not rendered
 *   - `/admin/assistant-ia` returns 404
 *   - the admin proxy route returns 404
 *
 * This is a *visibility* switch only. The API keeps its own independent gates
 * (`CAI_TOOLS_ENABLED` + the tenant `ai_sales_assistant` flag), so turning this on
 * does not by itself enable the backend. See docs/CAI_TOOLS_AUTH.md.
 *
 * Resolution order:
 *   1. `NEXT_PUBLIC_SHOW_AI_ASSISTANT` env var — for internal demos only
 *   2. `settings.showAiAssistantInAdmin` in the active company config
 *   3. false
 */
function resolveShowAiAssistant(): boolean {
  const override = process.env.NEXT_PUBLIC_SHOW_AI_ASSISTANT;
  if (override !== undefined && override !== "") {
    return /^(true|1)$/i.test(override);
  }
  const settings = (company.settings ?? {}) as Record<string, unknown>;
  return settings.showAiAssistantInAdmin === true;
}

export const showAiAssistantInAdmin: boolean = resolveShowAiAssistant();

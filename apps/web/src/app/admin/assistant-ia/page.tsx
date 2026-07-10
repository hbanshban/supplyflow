import { notFound } from "next/navigation";
import { showAiAssistantInAdmin } from "@/config/features";
import { AssistantIaClient } from "./AssistantIaClient";

/**
 * "Assistant IA commercial" — an OPTIONAL add-on package, hidden by default.
 *
 * When the feature is not enabled this route does not exist at all (404), so a
 * client demo of the classic MATOS application never surfaces it, even by typing
 * the URL. Enable it for an internal demo with:
 *
 *   NEXT_PUBLIC_SHOW_AI_ASSISTANT=true
 *
 * The backend keeps its own independent gates (CAI_TOOLS_ENABLED and the tenant
 * `ai_sales_assistant` flag), so this switch alone does not enable the API.
 */
export default function AssistantIaPage() {
  if (!showAiAssistantInAdmin) {
    notFound();
  }
  return <AssistantIaClient />;
}

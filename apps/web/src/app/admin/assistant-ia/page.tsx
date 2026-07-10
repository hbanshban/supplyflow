"use client";

import { useState } from "react";
import {
  Wand2,
  AlertTriangle,
  User,
  Package,
  ClipboardList,
  Loader2,
  MessageSquareText,
  Wrench,
  Info,
  ShieldCheck,
} from "lucide-react";
import { fmtMRU } from "@supplyflow/shared";
import { caiDraftQuotationFromText, type CaiAssistantData } from "@/lib/api-client";
import { PageHeader } from "@/components/ui/PageHeader";

const DEMO_PROMPT =
  "Préparer un devis pour filtre Hilux et batterie 12V pour le client Ahmed";

/** Non-negotiable guarantees, shown before any result exists. */
const GUARANTEES = [
  "Brouillon uniquement",
  "Validation humaine requise",
  "Aucun envoi automatique",
  "Aucun mouvement de stock",
];

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-gray-300 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700">
      <ShieldCheck className="h-3.5 w-3.5 text-green-600" aria-hidden />
      {children}
    </span>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
        {icon}
        {title}
      </h2>
      <div className="mt-2 text-sm">{children}</div>
    </div>
  );
}

/** Turns an API error code into an actionable local-setup hint (never a crash). */
function setupHint(code: string | undefined): { title: string; steps: string[] } {
  switch (code) {
    case "feature_disabled":
      return {
        title: "Assistant désactivé sur ce serveur",
        steps: [
          "Dans .env : CAI_TOOLS_ENABLED=true",
          "Activer aussi le drapeau du tenant : featureFlags.aiSalesAssistant = true",
          "Redémarrer l'API (npm run dev:api)",
        ],
      };
    case "unauthorized":
      return {
        title: "Jeton de service CAI manquant ou invalide",
        steps: [
          "Démo locale : CAI_TOOLS_LOCAL_DEMO_BYPASS=true (hors production)",
          "Ou définir CAI_TOOLS_SERVICE_TOKEN dans .env (côté serveur uniquement)",
          "Redémarrer l'API et le serveur web",
        ],
      };
    case "api_unreachable":
      return {
        title: "API SupplyFlow injoignable",
        steps: [
          "docker compose -f infra/docker/docker-compose.yml up -d postgres",
          "npm run dev:api",
          "Vérifier http://localhost:4000/health",
        ],
      };
    default:
      return {
        title: `Erreur inattendue (${code ?? "inconnue"})`,
        steps: [
          "Consulter les logs de l'API.",
          "Voir docs/demo/CAI_ASSISTANT_LOCAL_DEMO_RUNBOOK.md",
        ],
      };
  }
}

export default function AssistantIaPage() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CaiAssistantData | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  async function run(input?: string) {
    const value = (input ?? text).trim();
    if (!value) return;
    setText(value);
    setLoading(true);
    setErrorCode(null);
    setResult(null);
    const res = await caiDraftQuotationFromText(value);
    setLoading(false);
    if (!res.ok) {
      setErrorCode(res.errorCode ?? "unknown");
      return;
    }
    setResult(res.data ?? null);
  }

  const summary = result?.summary;
  const draft = result?.draft;

  return (
    <>
      <PageHeader
        title="Assistant IA commercial"
        subtitle="Prépare un brouillon de devis à partir d'une demande client. Traitement local et déterministe."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {GUARANTEES.map((g) => (
          <Badge key={g}>{g}</Badge>
        ))}
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
        <p className="text-sm text-amber-900">
          L&apos;assistant prépare uniquement un <strong>brouillon</strong>. Un humain doit valider
          avant envoi. Aucune facture, aucun mouvement de stock, aucun envoi client n&apos;est
          effectué automatiquement.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.25fr]">
        {/* ── Input ── */}
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <label className="block text-sm font-medium text-gray-700" htmlFor="cai-input">
            Collez la demande client
          </label>
          <textarea
            id="cai-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            placeholder="Ex : Préparer un devis pour filtre Hilux et batterie 12V pour le client Ahmed"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => run()}
              disabled={loading || !text.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-40"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Wand2 className="h-4 w-4" aria-hidden />
              )}
              Préparer un brouillon de devis
            </button>
            <button
              onClick={() => run(DEMO_PROMPT)}
              disabled={loading}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-40"
            >
              Exemple de démonstration
            </button>
          </div>

          <p className="mt-3 text-xs text-gray-400">
            Traitement local déterministe — aucune donnée n&apos;est envoyée à un service externe.
          </p>

          {errorCode && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-red-800">
                <Info className="h-4 w-4" aria-hidden />
                {setupHint(errorCode).title}
              </p>
              <ul className="mt-2 list-disc pl-5 text-xs text-red-800">
                {setupHint(errorCode).steps.map((s) => (
                  <li key={s} className="font-mono">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* ── Output ── */}
        <section className="space-y-4">
          {!result && !errorCode && (
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-12 text-center text-sm text-gray-500">
              Le brouillon proposé apparaîtra ici. Cliquez sur « Exemple de démonstration » pour
              essayer.
            </div>
          )}

          {summary && (
            <>
              <Section
                icon={<MessageSquareText className="h-4 w-4 text-gray-400" aria-hidden />}
                title="Demande comprise"
              >
                <p className="text-gray-700">{summary.normalizedRequest}</p>
              </Section>

              <Section icon={<User className="h-4 w-4 text-gray-400" aria-hidden />} title="Client détecté">
                {summary.detectedCustomerName ? (
                  <span className="font-medium">{summary.detectedCustomerName}</span>
                ) : (
                  <span className="text-gray-500">Aucun client détecté dans la demande.</span>
                )}
              </Section>

              <Section icon={<Package className="h-4 w-4 text-gray-400" aria-hidden />} title="Produits suggérés">
                {summary.detectedProducts.length === 0 ? (
                  <p className="text-gray-500">Aucun produit identifié.</p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {summary.detectedProducts.map((p, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 py-2">
                        <span>
                          {p.matched ? (
                            <span className="font-medium">{p.name}</span>
                          ) : (
                            <span className="text-gray-500">« {p.term} » — non trouvé au catalogue</span>
                          )}
                          {p.quantity ? <span className="ml-2 text-gray-500">× {p.quantity}</span> : null}
                        </span>
                        <span className={p.matched ? "text-xs text-green-700" : "text-xs text-amber-600"}>
                          {p.matched
                            ? `trouvé${typeof p.confidence === "number" && p.confidence < 1 ? " (partiel)" : ""}`
                            : "à sourcer"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              <Section
                icon={<Wrench className="h-4 w-4 text-gray-400" aria-hidden />}
                title="Compatibilités / spécifications détectées"
              >
                {summary.detectedCompatibility.length === 0 &&
                summary.detectedSpecifications.length === 0 ? (
                  <p className="text-gray-500">Aucune.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {summary.detectedCompatibility.map((c) => (
                      <span
                        key={c.term}
                        className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-800"
                      >
                        Compatibilité : {c.term} {c.resolved ? "" : "(non vérifiée)"}
                      </span>
                    ))}
                    {summary.detectedSpecifications.map((s) => (
                      <span
                        key={s.term}
                        className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800"
                      >
                        {s.label} : {s.term}
                      </span>
                    ))}
                  </div>
                )}
                {summary.requiresCompatibilityConfirmation && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Compatibilité non prouvée par le catalogue — un humain doit la confirmer avant
                    envoi.
                  </p>
                )}
              </Section>

              {summary.missingInformation.length > 0 && (
                <Section
                  icon={<Info className="h-4 w-4 text-gray-400" aria-hidden />}
                  title="Informations manquantes"
                >
                  <ul className="list-disc pl-5 text-gray-600">
                    {summary.missingInformation.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </Section>
              )}

              {draft ? (
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                  <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-700">
                    <ClipboardList className="h-4 w-4 text-gray-400" aria-hidden /> Brouillon de devis
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                      brouillon
                    </span>
                  </h2>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-xs text-gray-500 uppercase">
                        <tr>
                          <th className="py-1 text-left">Description</th>
                          <th className="py-1 text-right">Qté</th>
                          <th className="py-1 text-right">PU</th>
                          <th className="py-1 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {draft.items.map((it, i) => (
                          <tr key={i}>
                            <td className="py-1.5">{it.description}</td>
                            <td className="py-1.5 text-right">{it.quantity}</td>
                            <td className="py-1.5 text-right">{fmtMRU(it.unitPrice)}</td>
                            <td className="py-1.5 text-right font-medium">{fmtMRU(it.lineTotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t border-gray-200">
                          <td colSpan={3} className="py-2 text-right font-semibold">
                            Total
                          </td>
                          <td className="py-2 text-right font-bold">{fmtMRU(draft.total)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {draft.warnings.length > 0 && (
                    <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2">
                      <p className="text-xs font-semibold text-amber-800">Avertissements</p>
                      <ul className="mt-1 list-disc pl-4 text-xs text-amber-800">
                        {draft.warnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p className="mt-3 text-xs text-gray-500">
                    Devis n° : <span className="font-medium">non attribué</span> (attribué uniquement
                    à l&apos;envoi par un humain).
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">
                  Aucun produit du catalogue n&apos;a pu être associé — aucun brouillon créé.
                </div>
              )}

              <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm">
                <p className="flex items-center gap-2 font-semibold text-amber-900">
                  <AlertTriangle className="h-4 w-4" aria-hidden />
                  Validation humaine requise
                </p>
                <p className="mt-1 text-amber-900">{result?.notice}</p>
                <p className="mt-2 text-amber-900">
                  <span className="font-semibold">Action recommandée : </span>
                  {summary.recommendedNextAction}
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}

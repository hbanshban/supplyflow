"use client";

import { useState } from "react";
import { Wand2, AlertTriangle, User, Package, ClipboardList, Loader2 } from "lucide-react";
import { fmtMRU } from "@supplyflow/shared";
import { caiDraftQuotationFromText, type CaiAssistantData } from "@/lib/api-client";
import { PageHeader } from "@/components/ui/PageHeader";

const DEMO_PROMPT =
  "Prépare un devis pour filtre Hilux et batterie 12V pour le client Ahmed.";

export default function AssistantIaPage() {
  const [text, setText] = useState(DEMO_PROMPT);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CaiAssistantData | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    setResult(null);
    const res = await caiDraftQuotationFromText(text.trim());
    setLoading(false);
    if (!res.ok) {
      setError(
        res.errorCode === "feature_disabled"
          ? "Assistant désactivé pour ce tenant. Activez le drapeau « ai_sales_assistant » dans la configuration."
          : res.errorCode === "api_unreachable"
            ? "API SupplyFlow injoignable. Démarrez l'API et la base de données locale, puis réessayez."
            : `Erreur: ${res.errorCode}`,
      );
      return;
    }
    setResult(res.data ?? null);
  }

  return (
    <>
      <PageHeader
        title="Assistant IA commercial"
        subtitle="Aide à la préparation de brouillons de devis à partir d'une demande client"
      />

      {/* Draft-only warning — always visible */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
        <p className="text-sm text-amber-900">
          L&apos;assistant prépare uniquement un <strong>brouillon</strong>. Un humain doit valider
          avant envoi. Aucune facture, aucun mouvement de stock, aucun envoi client n&apos;est
          effectué automatiquement.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* Input */}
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
            placeholder="Ex : Prépare un devis pour filtre Hilux et batterie 12V pour le client Ahmed."
          />
          <button
            onClick={run}
            disabled={loading || !text.trim()}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-40"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Wand2 className="h-4 w-4" aria-hidden />}
            Préparer un brouillon de devis
          </button>
          <p className="mt-2 text-xs text-gray-400">
            Traitement local déterministe — aucune donnée n&apos;est envoyée à un service externe.
          </p>
          {error && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}
        </section>

        {/* Output */}
        <section className="space-y-4">
          {!result && !error && (
            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-10 text-center text-sm text-gray-500">
              Le brouillon proposé apparaîtra ici.
            </div>
          )}

          {result && (
            <>
              {/* Detected customer */}
              <div className="rounded-xl border border-gray-200 bg-white p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <User className="h-4 w-4 text-gray-400" aria-hidden /> Client détecté
                </h2>
                <p className="mt-2 text-sm">
                  {result.summary.detectedCustomerName ? (
                    <span className="font-medium">{result.summary.detectedCustomerName}</span>
                  ) : (
                    <span className="text-gray-500">Aucun client détecté dans la demande.</span>
                  )}
                </p>
              </div>

              {/* Detected / suggested products */}
              <div className="rounded-xl border border-gray-200 bg-white p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <Package className="h-4 w-4 text-gray-400" aria-hidden /> Produits suggérés
                </h2>
                <ul className="mt-2 divide-y divide-gray-100">
                  {result.summary.detectedProducts.map((p, i) => (
                    <li key={i} className="flex items-center justify-between py-2 text-sm">
                      <span>
                        {p.matched ? (
                          <span className="font-medium">{p.name}</span>
                        ) : (
                          <span className="text-gray-500">« {p.term} » — non trouvé au catalogue</span>
                        )}
                        {p.quantity ? <span className="ml-2 text-gray-500">× {p.quantity}</span> : null}
                      </span>
                      <span className={p.matched ? "text-green-700" : "text-amber-600"}>
                        {p.matched ? "trouvé" : "à sourcer"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Draft preview */}
              {result.draft ? (
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <ClipboardList className="h-4 w-4 text-gray-400" aria-hidden /> Brouillon de devis
                    <span className="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                      brouillon
                    </span>
                  </h2>
                  <table className="mt-3 w-full text-sm">
                    <thead className="text-xs text-gray-500 uppercase">
                      <tr>
                        <th className="py-1 text-left">Description</th>
                        <th className="py-1 text-right">Qté</th>
                        <th className="py-1 text-right">PU</th>
                        <th className="py-1 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {result.draft.items.map((it, i) => (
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
                        <td colSpan={3} className="py-2 text-right font-semibold">Total</td>
                        <td className="py-2 text-right font-bold">{fmtMRU(result.draft.total)}</td>
                      </tr>
                    </tfoot>
                  </table>

                  {result.draft.warnings.length > 0 && (
                    <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2">
                      <p className="text-xs font-semibold text-amber-800">Avertissements</p>
                      <ul className="mt-1 list-disc pl-4 text-xs text-amber-800">
                        {result.draft.warnings.map((w, i) => (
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

              {/* Next action / missing info */}
              <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm">
                {result.summary.missingInformation.length > 0 && (
                  <>
                    <p className="font-semibold text-gray-700">Informations manquantes</p>
                    <ul className="mt-1 list-disc pl-4 text-gray-600">
                      {result.summary.missingInformation.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </>
                )}
                <p className="mt-2 text-gray-700">
                  <span className="font-semibold">Action recommandée : </span>
                  {result.summary.recommendedNextAction}
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}

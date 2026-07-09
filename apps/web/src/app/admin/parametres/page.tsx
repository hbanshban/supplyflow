import { branding } from "@/config/branding";
import { PageHeader } from "@/components/ui/PageHeader";

export default function ParametresPage() {
  const b = branding;
  const rows: [string, string][] = [
    ["Nom commercial", b.companyName],
    ["Raison sociale", b.legalName],
    ["Slogan", b.tagline],
    ["Adresse", b.contact.address],
    ["Téléphones", b.contact.phones.join(" / ")],
    ["E-mail", b.contact.email],
    ["WhatsApp", b.contact.whatsapp],
    ["NIF", b.legal.nif ?? "—"],
    ["Banque", b.bank ? `${b.bank.name} — ${b.bank.accountHolder} — N° ${b.bank.accountNumber}` : "—"],
    ["Devise", `${b.currency.code}${b.currency.legacyDisplay ? ` (affichage ${b.currency.legacyDisplay.code} ×${b.currency.legacyDisplay.factor})` : ""}`],
    ["Validité des devis", `${b.documents.devisValidityDays} jours`],
    ["Numérotation", Object.values(b.documents.numberingPatterns).join(" · ")],
    ["Langues", `${b.locales.enabled.join(", ")} (prévu : ${b.locales.planned.join(", ")})`],
  ];

  return (
    <>
      <PageHeader
        title="Paramètres société"
        subtitle="Configuration du tenant — lue depuis templates/matos/branding.json (édition via l'API plus tard)"
      />
      <div className="max-w-3xl overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center gap-4 border-b border-gray-200 bg-gray-50 px-6 py-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.logoPath} alt={b.companyName} className="h-14 w-auto rounded bg-white object-contain" />
          <div>
            <p className="font-bold">{b.legalName}</p>
            <p className="text-sm text-gray-500">Tenant : {b.tenantSlug}</p>
          </div>
        </div>
        <dl className="divide-y divide-gray-100">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 px-6 py-3 sm:grid-cols-[200px_1fr]">
              <dt className="text-sm font-semibold text-gray-500">{k}</dt>
              <dd className="text-sm">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="border-t border-gray-200 px-6 py-3">
          <span className="mr-3 text-sm font-semibold text-gray-500">Couleurs</span>
          {Object.entries(b.colors).map(([name, hex]) => (
            <span key={name} className="mr-2 inline-flex items-center gap-1.5 text-xs text-gray-600">
              <span className="inline-block h-4 w-4 rounded border border-gray-200" style={{ backgroundColor: hex }} />
              {name}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

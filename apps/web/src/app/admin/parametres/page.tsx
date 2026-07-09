import { branding } from "@/config/branding";
import { PageHeader } from "@/components/ui/PageHeader";
import { listCompanySettings } from "@/lib/api-client";

function asObject(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export default async function ParametresPage() {
  const b = branding;
  const apiSettings = await listCompanySettings();
  const settingsByKey = new Map(apiSettings?.map((setting) => [setting.key, setting.value]) ?? []);
  const companyProfile = asObject(settingsByKey.get("company_profile"));
  const legal = asObject(companyProfile.legal);
  const contact = asObject(companyProfile.contact);
  const bank = asObject(companyProfile.bank);
  const localization = asObject(settingsByKey.get("localization"));
  const documentNumbering = asObject(settingsByKey.get("document_numbering"));
  const businessRules = asObject(settingsByKey.get("business_rules"));
  const sequences = Array.isArray(documentNumbering.sequences)
    ? documentNumbering.sequences
        .map((sequence) => asString(asObject(sequence).pattern))
        .filter((value): value is string => Boolean(value))
    : Object.values(b.documents.numberingPatterns);
  const source = apiSettings ? "API SupplyFlow" : "configuration locale";

  const rows: [string, string][] = [
    ["Nom commercial", asString(legal.tradeName) ?? b.companyName],
    ["Raison sociale", asString(legal.legalName) ?? b.legalName],
    ["Slogan", asString(businessRules.tagline) ?? b.tagline],
    [
      "Adresse",
      [
        asString(contact.addressLine1),
        asString(contact.addressLine2),
        asString(contact.city),
        asString(contact.country)
      ]
        .filter(Boolean)
        .join(", ") || b.contact.address
    ],
    ["Téléphones", Array.isArray(contact.phones) ? contact.phones.join(" / ") : b.contact.phones.join(" / ")],
    ["E-mail", asString(contact.email) ?? b.contact.email],
    ["WhatsApp", asString(contact.whatsapp) ?? b.contact.whatsapp],
    ["NIF", asString(legal.nif) ?? b.legal.nif ?? "—"],
    [
      "Banque",
      asString(bank.bankName) && asString(bank.accountNumber)
        ? `${asString(bank.bankName)} — ${asString(bank.accountHolder) ?? asString(legal.legalName) ?? b.legalName} — N° ${asString(bank.accountNumber)}`
        : b.bank
          ? `${b.bank.name} — ${b.bank.accountHolder} — N° ${b.bank.accountNumber}`
          : "—"
    ],
    [
      "Devise",
      `${asString(localization.currency) ?? b.currency.code}${b.currency.legacyDisplay ? ` (affichage ${b.currency.legacyDisplay.code} ×${b.currency.legacyDisplay.factor})` : ""}`
    ],
    ["Validité des devis", `${typeof businessRules.devisValidityDays === "number" ? businessRules.devisValidityDays : b.documents.devisValidityDays} jours`],
    ["Numérotation", sequences.join(" · ")],
    ["Langues", `${b.locales.enabled.join(", ")} (prévu : ${b.locales.planned.join(", ")})`],
  ];

  return (
    <>
      <PageHeader
        title="Paramètres société"
        subtitle={`Configuration du tenant — ${source}`}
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

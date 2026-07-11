import {
  documentTotalMru,
  fmtDate,
  fmtLegacy,
  fmtMRU,
  fmtNumber,
  type DocumentType,
  type TradeDocument,
} from "@supplyflow/shared";
import { branding } from "@/config/branding";
import { StatusBadge } from "@/components/ui/StatusBadge";

/**
 * Visual document preview — layout modeled on MATOS's existing Excel templates
 * (templates/matos/DEVIS.xlsx, FACTURE.xlsx, BL.xlsx): company header, meta box,
 * company/client blocks, item table, MRU totals (+ legacy MRO line), payment
 * info (facture), terms and signature area. Printable via the browser
 * (window.print → PDF) until server-side PDF generation exists.
 */

const TITLES: Record<DocumentType, string> = {
  devis: "DEVIS",
  facture: "FACTURE",
  bon_livraison: "BON DE LIVRAISON",
  bon_commande: "BON DE COMMANDE",
};

const PARTNER_LABEL: Record<DocumentType, string> = {
  devis: "CLIENT",
  facture: "CLIENT",
  bon_livraison: "CLIENT",
  bon_commande: "FOURNISSEUR",
};

export function DocumentPreview({ doc }: { doc: TradeDocument }) {
  const b = branding;
  const showPrices = doc.type !== "bon_livraison";
  const total = documentTotalMru(doc);
  const legacy = b.currency.legacyDisplay;

  const metaRows: [string, string][] = [
    ["DATE", fmtDate(doc.date)],
    [`${TITLES[doc.type]} N°`, doc.number],
  ];
  if (doc.type === "devis") {
    metaRows.push(["CLIENT ID", doc.partnerId.toUpperCase()]);
    metaRows.push(["VALIDITÉ", `${doc.validityDays ?? b.documents.devisValidityDays} jours`]);
  } else {
    metaRows.push([doc.type === "bon_commande" ? "FOURNISSEUR ID" : "CLIENT ID", doc.partnerId.toUpperCase()]);
    if (doc.orderRef) metaRows.push(["COMMANDE N°", doc.orderRef]);
  }

  return (
    <div className="doc-sheet doc-print-area mx-auto flex flex-col rounded border border-gray-200 p-8 shadow-sm print:rounded-none print:border-0">
      {/* Header: logo + title/meta */}
      <div className="flex items-start justify-between gap-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={b.logoPath} alt={b.companyName} className="h-20 w-auto object-contain" />
        <div className="text-right">
          <h1 className="text-2xl font-bold tracking-wide" style={{ color: b.colors.primary }}>
            {TITLES[doc.type]}
          </h1>
          <div className="mt-1 flex justify-end"><StatusBadge status={doc.status} /></div>
          <table className="mt-2 ml-auto text-xs">
            <tbody>
              {metaRows.map(([k, v]) => (
                <tr key={k}>
                  <td className="border border-gray-300 bg-gray-50 px-2 py-1 font-semibold whitespace-nowrap">{k}</td>
                  <td className="border border-gray-300 px-2 py-1 whitespace-nowrap">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Company / partner blocks */}
      <div className="mt-6 grid grid-cols-2 gap-6 text-xs">
        <div className="border border-gray-300">
          <p className="border-b border-gray-300 bg-gray-50 px-2 py-1 font-bold">{b.legalName}</p>
          <dl className="space-y-0.5 px-2 py-2">
            <Row k="ADRESSE" v={b.contact.address} />
            <Row k="E-MAIL" v={b.contact.email} />
            {b.legal.nif && <Row k="NIF" v={b.legal.nif} />}
            <Row k="TEL" v={b.contact.phones.join(" / ")} />
          </dl>
        </div>
        <div className="border border-gray-300">
          <p className="border-b border-gray-300 bg-gray-50 px-2 py-1 font-bold">{PARTNER_LABEL[doc.type]}</p>
          <dl className="space-y-0.5 px-2 py-2">
            <Row k="NOM" v={doc.partnerName} />
            <Row k="ADRESSE" v={doc.partnerAddress ?? "—"} />
            {doc.partnerNif && <Row k="NIF" v={doc.partnerNif} />}
            <Row k="TEL" v={doc.partnerPhone ?? "—"} />
            {doc.incoterms && <Row k="INCOTERMS" v={doc.incoterms} />}
          </dl>
        </div>
      </div>

      {/* Items table */}
      <table className="mt-6 w-full border-collapse text-xs">
        <thead>
          <tr style={{ backgroundColor: b.colors.primary }} className="text-white">
            <th className="border border-gray-300 px-2 py-1.5 text-left">N°</th>
            <th className="border border-gray-300 px-2 py-1.5 text-left">DESCRIPTION</th>
            <th className="border border-gray-300 px-2 py-1.5 text-left">RÉFÉRENCE</th>
            <th className="border border-gray-300 px-2 py-1.5 text-right">QUANTITÉ</th>
            {showPrices && <th className="border border-gray-300 px-2 py-1.5 text-right">PRIX UNIT. (MRU)</th>}
            {showPrices && <th className="border border-gray-300 px-2 py-1.5 text-right">TOTAL (MRU)</th>}
          </tr>
        </thead>
        <tbody>
          {doc.lines.map((l) => (
            <tr key={l.item}>
              <td className="border border-gray-300 px-2 py-1.5">{l.item}</td>
              <td className="border border-gray-300 px-2 py-1.5">{l.description}</td>
              <td className="border border-gray-300 px-2 py-1.5">{l.reference}</td>
              <td className="border border-gray-300 px-2 py-1.5 text-right">{fmtNumber(l.qty)}</td>
              {showPrices && (
                <td className="border border-gray-300 px-2 py-1.5 text-right">
                  {l.unitPriceMru != null ? fmtNumber(l.unitPriceMru) : ""}
                </td>
              )}
              {showPrices && (
                <td className="border border-gray-300 px-2 py-1.5 text-right">
                  {l.unitPriceMru != null ? fmtNumber(l.unitPriceMru * l.qty) : ""}
                </td>
              )}
            </tr>
          ))}
          {/* filler rows to mimic the fixed-height Excel table */}
          {Array.from({ length: Math.max(0, 8 - doc.lines.length) }).map((_, i) => (
            <tr key={`f-${i}`}>
              {Array.from({ length: showPrices ? 6 : 4 }).map((_, j) => (
                <td key={j} className="border border-gray-300 px-2 py-1.5">
                  &nbsp;
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {showPrices && (
          <tfoot>
            <tr>
              <td colSpan={4} className="border-0" />
              <td className="border border-gray-300 bg-gray-50 px-2 py-1.5 text-right font-bold">TOTAL {b.currency.code}</td>
              <td className="border border-gray-300 px-2 py-1.5 text-right font-bold">{fmtNumber(total)}</td>
            </tr>
            {legacy && (
              <tr>
                <td colSpan={4} className="border-0" />
                <td className="border border-gray-300 bg-gray-50 px-2 py-1.5 text-right font-bold">TOTAL {legacy.code}</td>
                <td className="border border-gray-300 px-2 py-1.5 text-right font-bold">{fmtNumber(total * legacy.factor)}</td>
              </tr>
            )}
          </tfoot>
        )}
      </table>

      {/* Payments (facture) / delivery note (devis) */}
      <div className="mt-4 space-y-3 text-xs">
        {doc.type === "devis" && doc.deliveryNote && (
          <p>
            <span className="font-bold">DÉLAI : </span>
            {doc.deliveryNote}
          </p>
        )}
        {doc.type === "facture" && b.bank && (
          <div className="w-72 border border-gray-300">
            <p className="border-b border-gray-300 bg-gray-50 px-2 py-1 font-bold">COORDONNÉES DE PAIEMENT</p>
            <dl className="space-y-0.5 px-2 py-2">
              <Row k="Banque" v={b.bank.name} />
              <Row k="Nom complet" v={b.bank.accountHolder} />
              <Row k="N° Compte" v={b.bank.accountNumber} />
            </dl>
            {doc.paidMru != null && (
              <p className="border-t border-gray-300 px-2 py-1">
                Payé : <span className="font-semibold">{fmtMRU(doc.paidMru)}</span> — Reste :{" "}
                <span className="font-semibold">{fmtMRU(Math.max(0, total - doc.paidMru))}</span>
              </p>
            )}
          </div>
        )}
        {doc.notes && (
          <p>
            <span className="font-bold">Informations additionnelles : </span>
            {doc.notes}
          </p>
        )}
      </div>

      {/* Signature area */}
      <div className="mt-auto grid grid-cols-2 gap-6 pt-10 text-xs">
        <div>
          <p className="font-bold">
            {doc.type === "bon_livraison" ? "Réception client (nom, date, signature)" : "Le client"}
          </p>
          <div className="mt-2 h-20 border border-dashed border-gray-300" />
        </div>
        <div>
          <p className="font-bold">Pour {b.legalName} — signature et cachet</p>
          <div className="mt-2 h-20 border border-dashed border-gray-300" />
        </div>
      </div>

      <p className="mt-6 border-t border-gray-200 pt-2 text-center text-[10px] text-gray-500">
        {b.legalName} — {b.contact.address} — {b.contact.phones.join(" / ")} — {b.contact.email}
        {b.legal.nif ? ` — NIF ${b.legal.nif}` : ""}
      </p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-2">
      <dt className="w-20 shrink-0 font-semibold">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

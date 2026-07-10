"use client";

import { useState } from "react";
import { CheckCircle2, MessageCircle, Loader2 } from "lucide-react";
import { whatsappLink } from "@/config/branding";
import { submitPublicInquiry } from "@/lib/api-client";

/**
 * Quote request form. Submits to the public inquiry endpoint
 * (POST /api/v1/public/inquiries). If the API is unreachable, it still offers a
 * WhatsApp handoff so the visitor is never blocked.
 */
export function QuoteRequestForm({ prefill, isRental }: { prefill: string; isRental: boolean }) {
  const [sent, setSent] = useState(false);
  const [stored, setStored] = useState(false);
  const [summary, setSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>();

  if (sent) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" aria-hidden />
        <h2 className="mt-4 text-xl font-bold text-green-900">
          {stored ? "Demande envoyée — merci !" : "Demande prête à envoyer"}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-green-800">
          {stored
            ? "Nous vous recontacterons rapidement. Vous pouvez aussi nous joindre sur WhatsApp :"
            : "Nous n'avons pas pu enregistrer la demande en ligne. Envoyez-la directement sur WhatsApp :"}
        </p>
        <a
          href={whatsappLink(summary)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700"
        >
          <MessageCircle className="h-5 w-5" aria-hidden />
          Envoyer sur WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form
      className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const name = String(data.get("name") ?? "");
        const company = String(data.get("company") ?? "");
        const phone = String(data.get("phone") ?? "");
        const email = String(data.get("email") ?? "");
        const kind = String(data.get("kind") ?? "");
        const details = String(data.get("details") ?? "");
        setSummary(`Bonjour, je souhaite un devis.\nType : ${kind}\nSociété : ${company || "—"}\nBesoin : ${details}`);
        setSubmitting(true);
        setError(undefined);
        void (async () => {
          const res = await submitPublicInquiry({
            name: company ? `${name} (${company})` : name,
            phone,
            email: email || undefined,
            products: kind,
            message: details
          });
          setSubmitting(false);
          if (!res.ok && res.error && res.error !== "api_unreachable") {
            setError(res.error);
            return;
          }
          setStored(res.ok);
          setSent(true);
        })();
      }}
    >
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Nom complet <span className="text-primary">*</span></span>
          <input name="name" required className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Société</span>
          <input name="company" className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Téléphone / WhatsApp <span className="text-primary">*</span></span>
          <input name="phone" type="tel" required placeholder="+222 …" className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">E-mail</span>
          <input name="email" type="email" className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
        </label>
      </div>

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-gray-700">Type de demande</span>
        <select name="kind" defaultValue={isRental ? "Location d'équipement" : "Pièces / fournitures"} className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none">
          <option>Pièces / fournitures</option>
          <option>Location d&apos;équipement</option>
          <option>Procurement / projet</option>
          <option>Autre</option>
        </select>
      </label>

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-gray-700">Votre besoin <span className="text-primary">*</span></span>
        <textarea
          name="details"
          required
          rows={5}
          defaultValue={prefill ? `${prefill}\nQuantité : ` : ""}
          placeholder="Références, quantités, machine concernée, durée de location…"
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
        />
      </label>

      <button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark disabled:opacity-40 sm:w-auto">
        {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Envoyer la demande
      </button>
      <p className="text-xs text-gray-500">
        Vos coordonnées ne sont utilisées que pour répondre à votre demande.
      </p>
    </form>
  );
}

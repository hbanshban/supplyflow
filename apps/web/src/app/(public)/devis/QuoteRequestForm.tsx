"use client";

import { useState } from "react";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { whatsappLink } from "@/config/branding";

/**
 * Quote request form — MOCK submission only.
 * Later: POST /api/v1/inquiries (kind: "devis" | "reservation").
 */
export function QuoteRequestForm({ prefill, isRental }: { prefill: string; isRental: boolean }) {
  const [sent, setSent] = useState(false);
  const [summary, setSummary] = useState("");

  if (sent) {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" aria-hidden />
        <h2 className="mt-4 text-xl font-bold text-green-900">Demande enregistrée (démonstration)</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-green-800">
          L&apos;envoi réel sera activé avec le backend. En attendant, envoyez votre demande
          directement sur WhatsApp :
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
        setSummary(
          `Bonjour, je souhaite un devis.\nType : ${data.get("kind")}\nSociété : ${data.get("company") || "—"}\nBesoin : ${data.get("details")}`,
        );
        setSent(true);
      }}
    >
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

      <button type="submit" className="w-full rounded-lg bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark sm:w-auto">
        Envoyer la demande
      </button>
      <p className="text-xs text-gray-500">
        Vos coordonnées ne sont utilisées que pour répondre à votre demande.
      </p>
    </form>
  );
}

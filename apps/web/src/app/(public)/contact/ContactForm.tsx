"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";

/** Contact form — MOCK submission. Later: POST /api/v1/inquiries (kind: "contact"). */
export function ContactForm() {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-green-200 bg-green-50 p-10 text-center">
        <CheckCircle2 className="h-10 w-10 text-green-600" aria-hidden />
        <p className="mt-3 font-semibold text-green-900">Message enregistré (démonstration)</p>
        <p className="mt-1 text-sm text-green-800">L&apos;envoi réel sera activé avec le backend.</p>
      </div>
    );
  }

  return (
    <form
      className="space-y-4 rounded-xl border border-gray-200 bg-white p-6"
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Nom <span className="text-primary">*</span></span>
          <input name="name" required className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Téléphone <span className="text-primary">*</span></span>
          <input name="phone" type="tel" required className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
        </label>
      </div>
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-gray-700">Message <span className="text-primary">*</span></span>
        <textarea name="message" required rows={5} className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
      </label>
      <button type="submit" className="rounded-lg bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark">
        Envoyer le message
      </button>
    </form>
  );
}

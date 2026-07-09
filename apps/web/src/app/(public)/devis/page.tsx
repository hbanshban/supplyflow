import type { Metadata } from "next";
import { QuoteRequestForm } from "./QuoteRequestForm";
import { branding } from "@/config/branding";

export const metadata: Metadata = { title: "Demande de devis" };

export default async function DevisPage({
  searchParams,
}: {
  searchParams: Promise<{ produit?: string; equipement?: string; type?: string }>;
}) {
  const params = await searchParams;
  const prefill = params.equipement ?? params.produit ?? "";
  const isRental = params.type === "location";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold">Demande de devis</h1>
      <p className="mt-3 text-gray-600">
        Décrivez votre besoin — pièces, consommables ou location d&apos;équipement. Notre équipe
        vous répond rapidement avec un devis détaillé. Vous pouvez aussi nous joindre directement
        au {branding.contact.phones[0]}.
      </p>
      <div className="mt-8">
        <QuoteRequestForm prefill={prefill} isRental={isRental} />
      </div>
    </div>
  );
}

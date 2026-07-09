import type { Metadata } from "next";
import Link from "next/link";
import { Cog } from "lucide-react";
import { mockEquipment } from "@supplyflow/shared";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata: Metadata = { title: "Location d'engins" };

export default function LocationPage() {
  const fleet = mockEquipment.filter((e) => e.published);
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="relative mb-10 overflow-hidden rounded-2xl bg-gray-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/matos/haul-truck.jpg" alt="" className="h-56 w-full object-cover opacity-60 sm:h-64" />
        <div className="absolute inset-0 flex items-end p-6 sm:p-8">
          <p className="max-w-xl text-lg font-semibold text-white sm:text-xl">
            Des équipements fiables, mobilisés rapidement sur vos chantiers et sites.
          </p>
        </div>
      </div>
      <h1 className="text-4xl font-bold">Location d&apos;engins & équipements</h1>
      <p className="mt-3 max-w-2xl text-gray-600">
        Groupes électrogènes, compresseurs, pompes et engins de chantier — à la journée, à la
        semaine ou au mois. Tarifs communiqués sur demande selon la durée et le site.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fleet.map((e) => (
          <div key={e.id} className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 transition-shadow hover:shadow-md">
            <div className="flex items-center justify-between">
              <Cog className="h-6 w-6 text-gray-400" aria-hidden />
              <StatusBadge status={e.status} />
            </div>
            <h2 className="mt-3 font-semibold">{e.name}</h2>
            <p className="text-sm text-gray-500">{e.category}</p>
            <p className="mt-1 flex-1 text-sm text-gray-600">{e.specs}</p>
            <Link
              href={`/devis?type=location&equipement=${encodeURIComponent(`${e.code} — ${e.name}`)}`}
              className="mt-4 rounded-lg bg-primary px-4 py-2 text-center text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Demander la disponibilité
            </Link>
          </div>
        ))}
      </div>

      <p className="mt-10 rounded-xl bg-gray-50 p-6 text-sm text-gray-600">
        Vous cherchez un équipement qui ne figure pas ici ? Nous pouvons le mobiliser via notre
        réseau de partenaires — <Link href="/contact" className="font-semibold text-primary hover:underline">contactez-nous</Link>.
      </p>
    </div>
  );
}

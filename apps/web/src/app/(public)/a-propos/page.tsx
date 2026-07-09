import type { Metadata } from "next";
import Link from "next/link";
import { branding } from "@/config/branding";

export const metadata: Metadata = { title: "À propos" };

const STEPS = [
  { n: "1", t: "Analyse du besoin", d: "Nous identifions avec vous la pièce ou l'équipement exact, à partir de vos références ou de vos machines." },
  { n: "2", t: "Sourcing", d: "Stock local en priorité, sinon sourcing international auprès de nos partenaires." },
  { n: "3", t: "Logistique", d: "Transport, dédouanement et documentation pris en charge jusqu'à la livraison." },
  { n: "4", t: "Suivi technique", d: "Assistance après livraison et suivi de vos besoins récurrents." },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="max-w-3xl">
        <h1 className="text-4xl font-bold">À propos de {branding.companyName}</h1>
        <p className="mt-6 text-lg leading-relaxed text-gray-700">
          {branding.legalName} est une entreprise mauritanienne spécialisée depuis 2014 dans la
          fourniture de pièces de rechange, de consommables et de matériels techniques pour les
          secteurs minier, pétrolier, énergétique et du BTP, ainsi que dans la location
          d&apos;engins et d&apos;équipements.
        </p>
        <p className="mt-4 leading-relaxed text-gray-700">
          Basés à Nouakchott, nous combinons un stock local pour les besoins urgents et un réseau
          de sourcing international pour les références spécifiques. Notre objectif : réduire vos
          immobilisations en vous livrant la bonne pièce, rapidement.
        </p>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/matos/mining-site.jpg" alt="Opérations minières" className="h-52 w-full rounded-2xl object-cover" loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/matos/warehouse-logistics.jpg" alt="Stock et logistique" className="h-52 w-full rounded-2xl object-cover" loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/matos/partnership.jpg" alt="Partenariat de confiance" className="h-52 w-full rounded-2xl object-cover" loading="lazy" />
      </div>

      <h2 className="mt-16 text-2xl font-bold">Notre méthode</h2>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s) => (
          <div key={s.n} className="rounded-xl border border-gray-200 p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-bold text-white">{s.n}</span>
            <h3 className="mt-4 font-semibold">{s.t}</h3>
            <p className="mt-2 text-sm text-gray-600">{s.d}</p>
          </div>
        ))}
      </div>

      <div className="mt-16 rounded-2xl bg-gray-50 p-8 text-center">
        <h2 className="text-2xl font-bold">Travaillons ensemble</h2>
        <p className="mx-auto mt-2 max-w-xl text-gray-600">
          Décrivez-nous votre besoin — nous vous répondons rapidement avec une solution et un devis.
        </p>
        <Link href="/devis" className="mt-6 inline-block rounded-lg bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark">
          Demander un devis
        </Link>
      </div>
    </div>
  );
}

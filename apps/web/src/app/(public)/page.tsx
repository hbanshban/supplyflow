import Link from "next/link";
import {
  Wrench,
  Car,
  Package,
  Droplets,
  Truck,
  Warehouse,
  Cog,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Phone,
} from "lucide-react";
import { mockCategories } from "@supplyflow/shared";
import { branding, whatsappLink } from "@/config/branding";
import { getPublicTenantConfig } from "@/lib/api-client";

const DOMAINS = [
  {
    icon: Wrench,
    title: "Pièces industrielles & minières",
    text: "Composants pour machines industrielles, engins miniers et équipements lourds.",
    image: "/images/matos/mining-operations.jpg",
    href: "/catalogue",
  },
  {
    icon: Car,
    title: "Pièces automobiles",
    text: "Pièces détachées et consommables pour véhicules légers, pick-up et poids lourds.",
    image: "/images/matos/auto-parts.jpg",
    href: "/catalogue",
  },
  {
    icon: Cog,
    title: "Location d'engins & équipements",
    text: "Groupes électrogènes, compresseurs, pompes et engins — courte ou longue durée.",
    image: "/images/matos/haul-truck.jpg",
    href: "/location",
  },
  {
    icon: Package,
    title: "Tuyauterie & matériel technique",
    text: "Tubes, vannes, raccords, flexibles et matériels techniques certifiés.",
    image: "/images/matos/pipes-banner.jpg",
    href: "/catalogue",
  },
  {
    icon: Truck,
    title: "Procurement & logistique",
    text: "Sourcing international, transport, dédouanement et documentation de bout en bout.",
    image: "/images/matos/port-logistics.jpg",
    href: "/services",
  },
  {
    icon: Warehouse,
    title: "Stock local & distribution",
    text: "Stock stratégique à Nouakchott pour des livraisons rapides sur site ou en atelier.",
    image: "/images/matos/warehouse-logistics.jpg",
    href: "/services",
  },
];

const WHY = [
  "Fournisseur des secteurs minier, énergétique et BTP depuis 2014",
  "Stock local à Nouakchott et délais de livraison courts",
  "Sourcing international multi-régions",
  "Accompagnement technique pour identifier la bonne pièce",
];

function publicWhatsappLink(phone: string | undefined, message: string) {
  if (!phone) {
    return whatsappLink(message);
  }

  return `https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`;
}

export default async function HomePage() {
  const publicConfig = await getPublicTenantConfig();
  const companyName = publicConfig?.displayName ?? branding.companyName;
  const phones = publicConfig?.contact.phones?.length
    ? publicConfig.contact.phones.join(" · ")
    : branding.contact.phones.join(" · ");
  const whatsapp = publicConfig?.contact.whatsapp ?? branding.contact.whatsapp;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gray-950 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-40"
          style={{ backgroundImage: "url(/images/matos/mining-site.jpg)" }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-950 via-gray-950/80 to-transparent" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-32">
          <div className="max-w-2xl">
            <p className="inline-block rounded-full border border-white/20 bg-white/10 px-4 py-1 text-sm font-semibold tracking-wide text-accent">
              Mauritanie & Afrique de l&apos;Ouest — depuis 2014
            </p>
            <h1 className="mt-6 text-4xl leading-tight font-bold sm:text-5xl lg:text-6xl">
              La bonne pièce,
              <br />
              <span className="text-accent">livrée rapidement.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-gray-300">
              {companyName} fournit pièces de rechange, consommables et équipements aux
              secteurs minier, énergétique, automobile et BTP — avec un stock local à Nouakchott
              et un réseau de sourcing international.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/devis"
                className="rounded-lg bg-primary px-6 py-3 font-semibold text-white shadow-lg hover:bg-primary-dark"
              >
                Demander un devis
              </Link>
              <a
                href={publicWhatsappLink(whatsapp, "Bonjour, je souhaite un devis.")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-6 py-3 font-semibold text-white shadow-lg hover:bg-green-700"
              >
                <MessageCircle className="h-5 w-5" aria-hidden />
                WhatsApp
              </a>
              <Link
                href="/catalogue"
                className="rounded-lg border border-white/30 px-6 py-3 font-semibold text-white hover:bg-white/10"
              >
                Voir le catalogue
              </Link>
            </div>
            <p className="mt-8 flex items-center gap-2 text-sm text-gray-400">
              <Phone className="h-4 w-4" aria-hidden />
              {phones}
            </p>
          </div>
        </div>
      </section>

      {/* Domains */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold sm:text-4xl">Nos domaines d&apos;intervention</h2>
          <p className="mt-3 text-lg text-gray-600">
            De la pièce détachée à la logistique de projet — un interlocuteur unique pour vos opérations.
          </p>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {DOMAINS.map((d) => (
            <Link
              key={d.title}
              href={d.href}
              className="group overflow-hidden rounded-2xl border border-gray-200 bg-white transition-shadow hover:shadow-lg"
            >
              <div className="relative h-44 overflow-hidden bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={d.image}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute bottom-3 left-3 rounded-lg bg-white/95 p-2 text-primary shadow">
                  <d.icon className="h-5 w-5" aria-hidden />
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-semibold group-hover:text-primary">{d.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{d.text}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  En savoir plus <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Categories strip */}
      <section className="bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold">Catalogue par catégorie</h2>
              <p className="mt-2 text-gray-600">Trouvez vos références et demandez un devis en quelques clics.</p>
            </div>
            <Link href="/catalogue" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
              Tout le catalogue <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {mockCategories.map((c) => (
              <Link
                key={c.id}
                href={`/catalogue?categorie=${c.slug}`}
                className="rounded-xl border border-gray-200 bg-white p-5 transition-all hover:border-primary hover:shadow-md"
              >
                <h3 className="font-semibold">{c.name}</h3>
                <p className="mt-1 text-sm text-gray-600">{c.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why + partnership image */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold">Pourquoi {companyName} ?</h2>
          <ul className="mt-6 space-y-4">
            {WHY.map((w) => (
              <li key={w} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" aria-hidden />
                <span className="text-gray-700">{w}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/a-propos" className="rounded-lg border border-gray-300 px-5 py-2.5 font-semibold hover:bg-gray-50">
              Découvrir l&apos;entreprise
            </Link>
            <Link href="/devis" className="rounded-lg bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark">
              Demander un devis
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/matos/field-inspection.jpg" alt="Inspection technique sur site" className="h-56 w-full rounded-2xl object-cover" loading="lazy" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/matos/warehouse-forklift.jpg" alt="Logistique et stock local" className="mt-8 h-56 w-full rounded-2xl object-cover" loading="lazy" />
        </div>
      </section>

      {/* CTA band */}
      <section className="relative overflow-hidden bg-gray-950 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: "url(/images/matos/heavy-tires.jpg)" }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
          <h2 className="text-3xl font-bold">Un besoin précis ?</h2>
          <p className="mx-auto mt-3 max-w-xl text-gray-300">
            Envoyez-nous votre liste de pièces ou votre besoin en équipement — nous répondons
            avec un devis clair et rapide.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/devis" className="rounded-lg bg-primary px-6 py-3 font-semibold hover:bg-primary-dark">
              Demander un devis gratuit
            </Link>
            <a
              href={publicWhatsappLink(whatsapp, "Bonjour, j'ai un besoin en pièces/équipement.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-6 py-3 font-semibold hover:bg-white/10"
            >
              <MessageCircle className="h-5 w-5" aria-hidden />
              Écrire sur WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

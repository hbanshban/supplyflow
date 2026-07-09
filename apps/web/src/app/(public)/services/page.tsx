import type { Metadata } from "next";
import Link from "next/link";
import { Wrench, Package, Droplets, Truck, Warehouse, Headphones } from "lucide-react";
import { getPublicTenantConfig } from "@/lib/api-client";

export const metadata: Metadata = { title: "Services" };

const SERVICES = [
  { icon: Wrench, image: "/images/matos/mining-operations.jpg", title: "Pièces de rechange industrielles & minières", text: "Fourniture de composants pour machines industrielles, engins miniers et équipements lourds : filtration, freinage, moteur, hydraulique, électricité." },
  { icon: Package, image: "/images/matos/pipes-banner.jpg", title: "Tuyauterie industrielle & matériels techniques", text: "Tubes, vannes, raccords, flexibles et matériels techniques sourcés auprès d'un réseau garantissant fiabilité et qualité." },
  { icon: Droplets, image: "/images/matos/heavy-tires.jpg", title: "Lubrifiants, pneus & batteries", text: "Gamme complète d'huiles moteur et hydrauliques, graisses, pneumatiques VL/PL/génie civil et batteries pour flottes et engins." },
  { icon: Truck, image: "/images/matos/port-logistics.jpg", title: "Procurement & logistique de projet", text: "Coordination de bout en bout : gestion fournisseurs, transport international, dédouanement et documentation." },
  { icon: Warehouse, image: "/images/matos/warehouse-logistics.jpg", title: "Stock local & livraison rapide", text: "Stock stratégique à Nouakchott pour les consommables critiques — livraison rapide sur site ou en atelier." },
  { icon: Headphones, image: "/images/matos/field-inspection.jpg", title: "Support technique", text: "Identification de pièces, vérification de compatibilité et conseil sur vos équipements." },
];

const SERVICE_VISUALS = [
  { icon: Wrench, image: "/images/matos/mining-operations.jpg" },
  { icon: Package, image: "/images/matos/pipes-banner.jpg" },
  { icon: Droplets, image: "/images/matos/heavy-tires.jpg" },
  { icon: Truck, image: "/images/matos/port-logistics.jpg" },
  { icon: Warehouse, image: "/images/matos/warehouse-logistics.jpg" },
  { icon: Headphones, image: "/images/matos/field-inspection.jpg" },
];

export default async function ServicesPage() {
  const publicConfig = await getPublicTenantConfig();
  const services = publicConfig?.services.length
    ? publicConfig.services.map((service, index) => ({
        ...service,
        icon: SERVICE_VISUALS[index % SERVICE_VISUALS.length].icon,
        image: SERVICE_VISUALS[index % SERVICE_VISUALS.length].image,
        text: service.description
      }))
    : SERVICES;

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-bold">Nos services</h1>
      <p className="mt-3 max-w-2xl text-lg text-gray-600">
        Un partenaire unique pour l&apos;approvisionnement, le stock et l&apos;équipement de vos opérations.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <div key={s.title} className="group overflow-hidden rounded-2xl border border-gray-200 bg-white transition-shadow hover:shadow-lg">
            <div className="relative h-40 overflow-hidden bg-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
              <span className="absolute bottom-3 left-3 rounded-lg bg-white/95 p-2 text-primary shadow">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
            </div>
            <div className="p-5">
              <h2 className="font-semibold">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{s.text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-12 text-center">
        <Link href="/devis" className="inline-block rounded-lg bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark">
          Décrire mon besoin
        </Link>
      </div>
    </div>
  );
}

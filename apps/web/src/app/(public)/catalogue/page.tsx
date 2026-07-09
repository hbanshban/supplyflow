import type { Metadata } from "next";
import { CatalogBrowser } from "./CatalogBrowser";

export const metadata: Metadata = { title: "Catalogue" };

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<{ categorie?: string }>;
}) {
  const { categorie } = await searchParams;
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold">Catalogue</h1>
      <p className="mt-3 max-w-2xl text-gray-600">
        Pièces de rechange et consommables disponibles ou sur commande. Les prix affichés sont
        indicatifs — demandez un devis pour une offre ferme.
      </p>
      <div className="mt-8">
        <CatalogBrowser initialCategory={categorie} />
      </div>
    </div>
  );
}

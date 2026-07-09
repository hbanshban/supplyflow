import Link from "next/link";
import { MapPin, Phone, Mail } from "lucide-react";
import { branding } from "@/config/branding";

export function SiteFooter() {
  const b = branding;
  return (
    <footer className="border-t border-gray-200 bg-gray-900 text-gray-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-white">{b.companyName}</p>
          <p className="mt-2 text-sm leading-relaxed">{b.tagline}.</p>
          {b.legal.nif && <p className="mt-3 text-xs text-gray-400">NIF : {b.legal.nif}</p>}
        </div>
        <div>
          <p className="font-semibold text-white">Navigation</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/catalogue" className="hover:text-white">Catalogue pièces</Link></li>
            <li><Link href="/location" className="hover:text-white">Location d&apos;engins</Link></li>
            <li><Link href="/services" className="hover:text-white">Nos services</Link></li>
            <li><Link href="/devis" className="hover:text-white">Demander un devis</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">Contact</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {b.contact.address}
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0" aria-hidden />
              {b.contact.phones.join(" / ")}
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0" aria-hidden />
              {b.contact.email}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} {b.legalName}. Tous droits réservés.
      </div>
    </footer>
  );
}

import type { Metadata } from "next";
import { MapPin, Phone, Mail, MessageCircle, Clock } from "lucide-react";
import { branding, whatsappLink } from "@/config/branding";
import { getPublicTenantConfig } from "@/lib/api-client";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = { title: "Contact" };

function publicWhatsappLink(phone: string | undefined, message: string) {
  if (!phone) {
    return whatsappLink(message);
  }

  return `https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`;
}

export default async function ContactPage() {
  const b = branding;
  const publicConfig = await getPublicTenantConfig();
  const contact = publicConfig?.contact;
  const address = [
    contact?.addressLine1,
    contact?.addressLine2,
    contact?.city,
    contact?.country
  ]
    .filter(Boolean)
    .join(", ") || b.contact.address;
  const phones = contact?.phones?.length ? contact.phones.join(" / ") : b.contact.phones.join(" / ");
  const email = contact?.email ?? b.contact.email;
  const whatsapp = contact?.whatsapp ?? b.contact.whatsapp;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold">Contactez-nous</h1>
      <p className="mt-3 max-w-2xl text-gray-600">
        Une question, une référence à vérifier, un besoin urgent ? Appelez-nous, écrivez-nous ou
        passez par WhatsApp.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <div className="space-y-5">
          <InfoRow icon={<MapPin className="h-5 w-5" aria-hidden />} label="Adresse" value={address} />
          <InfoRow icon={<Phone className="h-5 w-5" aria-hidden />} label="Téléphone" value={phones} />
          <InfoRow icon={<Mail className="h-5 w-5" aria-hidden />} label="E-mail" value={email} />
          <InfoRow icon={<Clock className="h-5 w-5" aria-hidden />} label="Horaires" value="Dimanche – Jeudi, 8h30 – 18h00" />
          <a
            href={publicWhatsappLink(whatsapp, "Bonjour, j'ai une question.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700"
          >
            <MessageCircle className="h-5 w-5" aria-hidden />
            Discuter sur WhatsApp
          </a>
        </div>
        <ContactForm />
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 rounded-lg bg-red-50 p-2 text-primary">{icon}</span>
      <div>
        <p className="text-sm font-semibold text-gray-500">{label}</p>
        <p className="text-gray-800">{value}</p>
      </div>
    </div>
  );
}

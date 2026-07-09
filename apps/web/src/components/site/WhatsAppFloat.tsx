import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/config/branding";

/** Floating WhatsApp CTA shown on every public page. */
export function WhatsAppFloat() {
  return (
    <a
      href={whatsappLink("Bonjour, je vous contacte depuis le site.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Nous contacter sur WhatsApp"
      className="fixed right-5 bottom-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-green-700"
    >
      <MessageCircle className="h-7 w-7" aria-hidden />
    </a>
  );
}

import {
  LayoutDashboard,
  Zap,
  Package,
  Tags,
  Boxes,
  Users,
  Factory,
  FileText,
  Receipt,
  Truck,
  ClipboardList,
  Cog,
  CalendarRange,
  ShieldCheck,
  Settings,
  Wand2,
  Inbox,
  type LucideIcon,
} from "lucide-react";

import { showAiAssistantInAdmin } from "@/config/features";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** When set, the item renders only if the corresponding feature is visible. */
  requiresFeature?: "aiAssistant";
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Full navigation, including optional add-on modules. Filtered below. */
const ALL_ADMIN_NAV: NavGroup[] = [
  {
    title: "Général",
    items: [
      { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
      { href: "/admin/vente", label: "Espace vendeur", icon: Zap },
      {
        href: "/admin/assistant-ia",
        label: "Assistant IA commercial",
        icon: Wand2,
        requiresFeature: "aiAssistant",
      },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/admin/produits", label: "Produits", icon: Package },
      { href: "/admin/categories", label: "Catégories", icon: Tags },
      { href: "/admin/stock", label: "Stock", icon: Boxes },
    ],
  },
  {
    title: "Ventes",
    items: [
      { href: "/admin/devis", label: "Devis", icon: FileText },
      { href: "/admin/factures", label: "Factures", icon: Receipt },
      { href: "/admin/bons-livraison", label: "Bons de livraison", icon: Truck },
      { href: "/admin/clients", label: "Clients", icon: Users },
      { href: "/admin/demandes", label: "Demandes", icon: Inbox },
    ],
  },
  {
    title: "Achats",
    items: [
      { href: "/admin/bons-commande", label: "Bons de commande", icon: ClipboardList },
      { href: "/admin/fournisseurs", label: "Fournisseurs", icon: Factory },
    ],
  },
  {
    title: "Location",
    items: [
      { href: "/admin/location-engins", label: "Engins & équipements", icon: Cog },
      { href: "/admin/reservations", label: "Réservations", icon: CalendarRange },
    ],
  },
  {
    title: "Administration",
    items: [
      { href: "/admin/utilisateurs", label: "Utilisateurs & rôles", icon: ShieldCheck },
      { href: "/admin/parametres", label: "Paramètres société", icon: Settings },
    ],
  },
];

const FEATURE_VISIBILITY: Record<NonNullable<NavItem["requiresFeature"]>, boolean> = {
  aiAssistant: showAiAssistantInAdmin,
};

/**
 * Navigation actually rendered. Optional add-ons (e.g. the AI assistant) are
 * omitted unless explicitly enabled, and empty groups disappear with them.
 */
export const ADMIN_NAV: NavGroup[] = ALL_ADMIN_NAV.map((group) => ({
  ...group,
  items: group.items.filter((item) => !item.requiresFeature || FEATURE_VISIBILITY[item.requiresFeature]),
})).filter((group) => group.items.length > 0);

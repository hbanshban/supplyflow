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
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const ADMIN_NAV: NavGroup[] = [
  {
    title: "Général",
    items: [
      { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
      { href: "/admin/vente", label: "Espace vendeur", icon: Zap },
      { href: "/admin/assistant-ia", label: "Assistant IA commercial", icon: Wand2 },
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

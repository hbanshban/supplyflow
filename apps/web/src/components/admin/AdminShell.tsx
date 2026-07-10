"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu, X, ExternalLink } from "lucide-react";
import { branding } from "@/config/branding";
import { clearAdminSession, getAdminSession, type AdminSession } from "@/lib/auth-client";
import { ADMIN_NAV } from "./nav";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<AdminSession | undefined>();

  useEffect(() => {
    if (pathname === "/admin/login") {
      return;
    }

    const current = getAdminSession();
    if (!current?.token) {
      router.replace("/admin/login");
      return;
    }

    setSession(current);
  }, [pathname, router]);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const sidebar = (
    <nav className="flex h-full flex-col overflow-y-auto" aria-label="Navigation admin">
      <div className="flex h-16 items-center gap-3 border-b border-gray-800 px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={branding.logoPath} alt="" className="h-9 w-auto rounded bg-white object-contain p-0.5" />
        <div className="leading-tight">
          <p className="text-sm font-bold text-white">{branding.companyName}</p>
          <p className="text-[11px] text-gray-400">Administration</p>
        </div>
      </div>
      <div className="flex-1 space-y-5 px-3 py-4">
        {ADMIN_NAV.map((group) => (
          <div key={group.title}>
            <p className="px-3 text-[11px] font-semibold tracking-wider text-gray-500 uppercase">{group.title}</p>
            <div className="mt-1 space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active ? "bg-primary text-white" : "text-gray-300 hover:bg-gray-800 hover:text-white"
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-gray-800 p-4">
        <Link href="/" className="flex items-center gap-2 text-xs text-gray-400 hover:text-white">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          Voir le site public
        </Link>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-gray-900 lg:block">{sidebar}</aside>

      {/* Mobile sidebar */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-gray-900">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6">
          <button className="rounded p-2 text-gray-600 hover:bg-gray-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Ouvrir le menu">
            <Menu className="h-6 w-6" />
          </button>
          <div className="hidden text-sm text-gray-500 lg:block">
            {branding.legalName} — environnement de démonstration (données fictives)
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right leading-tight">
              <p className="text-sm font-semibold">{session?.user.fullName ?? "Connexion..."}</p>
              <p className="text-xs text-gray-500">{session?.roles.map((role) => role.name).join(", ") ?? "Session locale"}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
              {(session?.user.fullName ?? "S").slice(0, 1)}
            </span>
            <button
              onClick={() => {
                clearAdminSession();
                router.replace("/admin/login");
              }}
              className="rounded p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              aria-label="Déconnexion"
              title="Déconnexion"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
      {open && (
        <button className="fixed top-3 right-3 z-50 rounded-full bg-gray-800 p-2 text-white lg:hidden" onClick={() => setOpen(false)} aria-label="Fermer le menu">
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

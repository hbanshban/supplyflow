"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { branding } from "@/config/branding";
import { loginAdmin } from "@/lib/auth-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <section className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={branding.logoPath} alt="" className="h-12 w-auto rounded bg-white object-contain" />
          <div>
            <h1 className="text-xl font-bold">Administration {branding.companyName}</h1>
            <p className="text-sm text-gray-500">Connexion locale MVP</p>
          </div>
        </div>

        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setError(undefined);
            setSubmitting(true);
            const form = new FormData(event.currentTarget);
            try {
              await loginAdmin(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
              router.replace("/admin");
            } catch (err) {
              setError(err instanceof Error ? err.message : "Connexion impossible.");
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">E-mail</span>
            <input
              name="email"
              type="email"
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">Mot de passe</span>
            <input
              name="password"
              type="password"
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden />
            {submitting ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        <p className="mt-4 text-xs leading-relaxed text-gray-500">
          MVP local: le jeton est stocké dans localStorage. En production, utiliser des cookies httpOnly, rotation de session et politiques CSRF.
        </p>
      </section>
    </main>
  );
}

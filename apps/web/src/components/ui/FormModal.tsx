"use client";

import { X } from "lucide-react";

/**
 * Generic modal with a form body. Submission is mock-only for now:
 * `onSubmit` receives the FormData; wire it to the API later.
 */
export function FormModal({
  open,
  title,
  onClose,
  onSubmit,
  submitLabel = "Enregistrer",
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit?: (data: FormData) => void;
  submitLabel?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600" aria-label="Fermer">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit?.(new FormData(e.currentTarget));
            onClose();
          }}
        >
          <div className="max-h-[60vh] space-y-4 overflow-y-auto px-5 py-4">{children}</div>
          <div className="flex justify-end gap-3 border-t border-gray-200 px-5 py-4">
            <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50">
              Annuler
            </button>
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Small labelled input helper used inside FormModal bodies. */
export function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-gray-700">
        {label}
        {required && <span className="text-primary"> *</span>}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
      />
    </label>
  );
}

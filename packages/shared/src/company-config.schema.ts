import { z } from "zod";

const nonEmptyString = z.string().trim().min(1);
const optionalNonEmptyString = z.string().trim().min(1).optional();
const currencyCode = z.string().trim().regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code.");
const localeCode = z
  .string()
  .trim()
  .regex(/^[a-z]{2}(-[A-Z]{2})?$/, "Locale must look like fr or fr-MR.");
const relativeAssetPath = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !value.includes(".."), "Asset paths cannot contain '..'.")
  .refine((value) => !/^[a-zA-Z]:[\\/]/.test(value), "Asset paths must be relative.")
  .refine((value) => !value.startsWith("/") && !value.startsWith("\\"), "Asset paths must be relative.");

export const companyModuleSchema = z.enum([
  "customers",
  "suppliers",
  "products",
  "inventory",
  "quotations",
  "invoices",
  "delivery_notes",
  "purchase_orders",
  "rentals",
  "attachments",
  "notifications",
  "reports",
  "settings",
  "users",
  "audit"
]);

export const companyDocumentTypeSchema = z.enum([
  "quotation",
  "invoice",
  "delivery_note",
  "purchase_order",
  "rental_booking"
]);

export const companyDocumentSequenceSchema = z.object({
  documentType: companyDocumentTypeSchema,
  prefix: nonEmptyString,
  pattern: nonEmptyString.refine(
    (value) => value.includes("{YYYY}") && (value.includes("{SEQ4}") || value.includes("{SEQ5}") || value.includes("{seq}")),
    "Document pattern must include {YYYY} and a sequence token."
  ),
  resetPolicy: z.enum(["never", "yearly", "monthly"]).default("yearly"),
  startAt: z.number().int().min(0).default(0),
  periodKey: optionalNonEmptyString
});

export const companyPermissionSchema = z.object({
  code: nonEmptyString,
  module: optionalNonEmptyString,
  action: optionalNonEmptyString,
  description: optionalNonEmptyString
});

export const companyRoleSchema = z.object({
  name: nonEmptyString,
  slug: nonEmptyString.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Role slug must be kebab-case."),
  description: optionalNonEmptyString,
  isSystem: z.boolean().default(true),
  permissions: z.array(nonEmptyString).min(1)
});

export const companyContactSchema = z.object({
  email: z.string().trim().email().optional(),
  phones: z.array(nonEmptyString).default([]),
  whatsapp: optionalNonEmptyString,
  website: z.string().trim().url().optional(),
  addressLine1: optionalNonEmptyString,
  addressLine2: optionalNonEmptyString,
  city: optionalNonEmptyString,
  country: optionalNonEmptyString
});

export const companyLegalSchema = z.object({
  legalName: optionalNonEmptyString,
  tradeName: optionalNonEmptyString,
  taxIdentifier: optionalNonEmptyString,
  registrationNumber: optionalNonEmptyString,
  nif: optionalNonEmptyString
});

export const companyBankSchema = z.object({
  bankName: optionalNonEmptyString,
  accountHolder: optionalNonEmptyString,
  accountNumber: optionalNonEmptyString,
  iban: optionalNonEmptyString,
  swift: optionalNonEmptyString,
  rib: optionalNonEmptyString
});

export const companyBrandingSchema = z.object({
  logoPath: relativeAssetPath.optional(),
  faviconPath: relativeAssetPath.optional(),
  primaryColor: optionalNonEmptyString,
  secondaryColor: optionalNonEmptyString,
  accentColor: optionalNonEmptyString,
  textColor: optionalNonEmptyString
});

export const companyLocalizationSchema = z.object({
  defaultLocale: localeCode,
  enabledLocales: z.array(localeCode).min(1),
  timezone: nonEmptyString,
  currency: currencyCode
});

export const companySeoSchema = z.object({
  title: optionalNonEmptyString,
  description: optionalNonEmptyString,
  keywords: z.array(nonEmptyString).default([]),
  canonicalUrl: z.string().trim().url().optional()
});

export const companyConfigSchema = z
  .object({
    tenantCode: nonEmptyString.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "tenantCode must be kebab-case."),
    tenantName: nonEmptyString,
    primaryDomain: optionalNonEmptyString,
    status: z.enum(["active", "suspended", "archived"]).default("active"),
    modules: z.array(companyModuleSchema).min(1),
    localization: companyLocalizationSchema,
    contact: companyContactSchema,
    legal: companyLegalSchema,
    bank: companyBankSchema.default({}),
    branding: companyBrandingSchema.default({}),
    seo: companySeoSchema.default({}),
    documentSequences: z.array(companyDocumentSequenceSchema).min(1),
    permissions: z.array(companyPermissionSchema).default([]),
    roles: z.array(companyRoleSchema).min(1),
    settings: z.record(z.unknown()).default({})
  })
  .superRefine((config, ctx) => {
    if (!config.localization.enabledLocales.includes(config.localization.defaultLocale)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["localization", "enabledLocales"],
        message: "enabledLocales must include defaultLocale."
      });
    }

    const documentTypes = new Set<string>();
    for (const sequence of config.documentSequences) {
      if (documentTypes.has(sequence.documentType)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["documentSequences"],
          message: `Duplicate document sequence for ${sequence.documentType}.`
        });
      }
      documentTypes.add(sequence.documentType);
    }

    const roleSlugs = new Set<string>();
    for (const role of config.roles) {
      if (roleSlugs.has(role.slug)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["roles"],
          message: `Duplicate role slug ${role.slug}.`
        });
      }
      roleSlugs.add(role.slug);
    }
  });

export type CompanyConfig = z.infer<typeof companyConfigSchema>;
export type CompanyModule = z.infer<typeof companyModuleSchema>;
export type CompanyDocumentType = z.infer<typeof companyDocumentTypeSchema>;

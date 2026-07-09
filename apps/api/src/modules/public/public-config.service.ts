type SettingRecord = {
  key: string;
  value: unknown;
};

export type TenantPublicSource = {
  slug: string;
  name: string;
  primaryDomain?: string | null;
  defaultLocale: string;
  defaultCurrency: string;
  timezone: string;
  settings?: SettingRecord[];
};

export type PublicTenantConfig = {
  tenantCode: string;
  displayName: string;
  legalName?: string;
  primaryDomain?: string;
  logoPath?: string;
  faviconPath?: string;
  colors: {
    primary?: string;
    secondary?: string;
    accent?: string;
    text?: string;
  };
  contact: {
    phones: string[];
    whatsapp?: string;
    email?: string;
    website?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    country?: string;
  };
  services: Array<{
    code: string;
    title: string;
    description: string;
    href?: string;
  }>;
  publicModules: string[];
  seo: {
    title?: string;
    description?: string;
    keywords: string[];
    canonicalUrl?: string;
  };
  locales: {
    defaultLocale: string;
    enabledLocales: string[];
    timezone: string;
    currency: string;
  };
  featureFlags: {
    aiSalesAssistant: boolean;
  };
};

function asObject(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function setting(settings: SettingRecord[] | undefined, key: string) {
  return asObject(settings?.find((item) => item.key === key)?.value);
}

function assetUrl(tenantCode: string, assetPath: unknown) {
  const value = asString(assetPath);
  if (!value) {
    return undefined;
  }

  const fileName = value.split(/[\\/]/).filter(Boolean).pop();
  return fileName ? `/branding/${tenantCode}/${fileName}` : undefined;
}

function servicesFromSettings(settings: Record<string, unknown>, modules: string[]) {
  const configured = settings.publicServices;
  if (Array.isArray(configured)) {
    return configured
      .map((item) => {
        const service = asObject(item);
        const code = asString(service.code);
        const title = asString(service.title);
        const description = asString(service.description);

        if (!code || !title || !description) {
          return undefined;
        }

        return {
          code,
          title,
          description,
          href: asString(service.href)
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }

  const fallback = [
    {
      code: "products",
      title: "Pieces et fournitures",
      description: "Catalogue de pieces, consommables et materiels techniques.",
      href: "/catalogue"
    },
    {
      code: "inventory",
      title: "Stock et disponibilite",
      description: "Suivi local des references disponibles et des mouvements de stock.",
      href: "/catalogue"
    },
    {
      code: "quotations",
      title: "Demandes de devis",
      description: "Reception et traitement des besoins clients jusqu'au devis.",
      href: "/devis"
    },
    {
      code: "rentals",
      title: "Location d'equipements",
      description: "Reservation et suivi de disponibilite pour les actifs louables.",
      href: "/location"
    }
  ];

  return fallback.filter((item) => modules.includes(item.code));
}

export function buildPublicTenantConfig(tenant: TenantPublicSource): PublicTenantConfig {
  const companyProfile = setting(tenant.settings, "company_profile");
  const legal = asObject(companyProfile.legal);
  const contact = asObject(companyProfile.contact);
  const branding = setting(tenant.settings, "branding");
  const localization = setting(tenant.settings, "localization");
  const seo = setting(tenant.settings, "seo");
  const enabledModules = setting(tenant.settings, "enabled_modules");
  const businessRules = setting(tenant.settings, "business_rules");
  const featureFlags = asObject(businessRules.featureFlags);
  const modules = asStringArray(enabledModules.modules);

  const displayName = asString(legal.tradeName) ?? asString(companyProfile.name) ?? tenant.name;
  const publicServices = servicesFromSettings(businessRules, modules);

  return {
    tenantCode: tenant.slug,
    displayName,
    legalName: asString(legal.legalName),
    primaryDomain: asString(tenant.primaryDomain),
    logoPath: assetUrl(tenant.slug, branding.logoPath),
    faviconPath: assetUrl(tenant.slug, branding.faviconPath),
    colors: {
      primary: asString(branding.primaryColor),
      secondary: asString(branding.secondaryColor),
      accent: asString(branding.accentColor),
      text: asString(branding.textColor)
    },
    contact: {
      phones: asStringArray(contact.phones),
      whatsapp: asString(contact.whatsapp),
      email: asString(contact.email),
      website: asString(contact.website),
      addressLine1: asString(contact.addressLine1),
      addressLine2: asString(contact.addressLine2),
      city: asString(contact.city),
      country: asString(contact.country)
    },
    services: publicServices,
    publicModules: modules.filter((module) =>
      ["products", "inventory", "quotations", "rentals", "attachments"].includes(module)
    ),
    seo: {
      title: asString(seo.title),
      description: asString(seo.description),
      keywords: asStringArray(seo.keywords),
      canonicalUrl: asString(seo.canonicalUrl)
    },
    locales: {
      defaultLocale: asString(localization.defaultLocale) ?? tenant.defaultLocale,
      enabledLocales: asStringArray(localization.enabledLocales),
      timezone: asString(localization.timezone) ?? tenant.timezone,
      currency: asString(localization.currency) ?? tenant.defaultCurrency
    },
    featureFlags: {
      aiSalesAssistant: featureFlags.aiSalesAssistant === true
    }
  };
}

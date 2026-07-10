import cors from "cors";
import express from "express";
import helmet from "helmet";
import { prisma } from "./db/prisma.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import { requestContext } from "./middleware/request-context.js";
import { tenantResolver } from "./middleware/tenant-resolver.js";
import { aiSalesAssistantRouter } from "./modules/ai/sales-assistant.routes.js";
import { caiToolsAuth } from "./modules/cai/cai-auth.middleware.js";
import { caiToolsRouter } from "./modules/cai/cai-tools.routes.js";
import { optionalAuth } from "./modules/auth/auth.middleware.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { publicRouter } from "./modules/public/public.routes.js";
import { deliveryNotesRouter } from "./modules/delivery-notes/delivery-notes.routes.js";
import { invoicesRouter } from "./modules/invoices/invoices.routes.js";
import { inquiriesRouter, publicInquiriesRouter } from "./modules/inquiries/inquiries.routes.js";
import { quotationsRouter } from "./modules/quotations/quotations.routes.js";
import { stockMovementsRouter } from "./modules/stock/stock-movements.routes.js";
import { tenantsRouter } from "./modules/tenants/tenants.routes.js";
import { permissionsRouter, rolesRouter, usersRouter } from "./modules/users/users.routes.js";
import { createCrudRouter } from "./utils/crud-router.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(requestContext);
  app.use(tenantResolver);
  app.use(optionalAuth);

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "supplyflow-api"
    });
  });

  const api = express.Router();

  api.use("/public", publicRouter);
  api.use("/public/inquiries", publicInquiriesRouter);
  api.use("/inquiries", inquiriesRouter);
  api.use("/ai/sales-assistant", aiSalesAssistantRouter);
  // Service-level gate runs before any CAI tool route.
  api.use("/cai", caiToolsAuth, caiToolsRouter);
  api.use("/auth", authRouter);
  api.use("/tenants", tenantsRouter);
  api.use(
    "/company-settings",
    createCrudRouter({
      modelName: "company_setting",
      delegateName: "companySetting",
      delegate: prisma.companySetting,
      tenantScoped: true,
      softDelete: true,
      searchableFields: ["key"],
      withCreatedBy: true,
      listPermission: "settings.read",
      writePermission: "settings.manage"
    })
  );
  api.use("/users", usersRouter);
  api.use("/roles", rolesRouter);
  api.use("/permissions", permissionsRouter);
  api.use(
    "/customers",
    createCrudRouter({
      modelName: "customer",
      delegateName: "customer",
      delegate: prisma.customer,
      tenantScoped: true,
      softDelete: true,
      searchableFields: ["name", "customerCode", "email", "phone"],
      withCreatedBy: true,
      listPermission: "customers.read",
      writePermission: "customers.write"
    })
  );
  api.use(
    "/suppliers",
    createCrudRouter({
      modelName: "supplier",
      delegateName: "supplier",
      delegate: prisma.supplier,
      tenantScoped: true,
      softDelete: true,
      searchableFields: ["name", "supplierCode", "email", "phone"],
      withCreatedBy: true,
      listPermission: "suppliers.read",
      writePermission: "suppliers.write"
    })
  );
  api.use(
    "/categories",
    createCrudRouter({
      modelName: "product_category",
      delegateName: "productCategory",
      delegate: prisma.productCategory,
      tenantScoped: true,
      softDelete: true,
      searchableFields: ["name", "slug"],
      withCreatedBy: true,
      listPermission: "products.read",
      writePermission: "products.write"
    })
  );
  api.use(
    "/products",
    createCrudRouter({
      modelName: "product",
      delegateName: "product",
      delegate: prisma.product,
      tenantScoped: true,
      softDelete: true,
      searchableFields: ["name", "sku", "brand", "manufacturerPartNumber", "barcode"],
      withCreatedBy: true,
      include: { category: true },
      listPermission: "products.read",
      writePermission: "products.write"
    })
  );
  api.use(
    "/stock-locations",
    createCrudRouter({
      modelName: "stock_location",
      delegateName: "stockLocation",
      delegate: prisma.stockLocation,
      tenantScoped: true,
      softDelete: true,
      searchableFields: ["code", "name"],
      withCreatedBy: true,
      listPermission: "stock.read",
      writePermission: "stock.manage"
    })
  );
  api.use("/stock-movements", stockMovementsRouter);
  api.use("/quotations", quotationsRouter);
  api.use("/invoices", invoicesRouter);
  api.use("/delivery-notes", deliveryNotesRouter);

  app.use("/api/v1", api);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

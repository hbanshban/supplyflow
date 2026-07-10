import { Prisma } from "@prisma/client";
import { AppError } from "./app-error.js";

/**
 * Turn a concise, safe message out of a Prisma validation error without leaking
 * the full schema dump / stack trace. Prisma validation messages look like:
 *
 *   Invalid `prisma.product.create()` invocation ...
 *   Unknown argument `purchasePrice`. Available options are marked with ?.
 *
 * We surface just the actionable line(s).
 */
function conciseValidationMessage(raw: string): string {
  const patterns = [
    /Unknown argument `[^`]+`\.?/g,
    /Unknown field `[^`]+`[^.]*\./g,
    /Argument `[^`]+` is missing\.?/g,
    /Argument [^:]+: (?:Got invalid value|Invalid value)[^\n]*/g,
    /Invalid value for argument `[^`]+`[^\n]*/g,
  ];
  const found: string[] = [];
  for (const re of patterns) {
    for (const m of raw.matchAll(re)) {
      const line = m[0].replace(/\s+/g, " ").trim();
      if (line && !found.includes(line)) found.push(line);
    }
  }
  if (found.length) return found.slice(0, 5).join(" ");
  return "The request contains invalid or unknown fields.";
}

/**
 * Map a Prisma error to an AppError with the right HTTP status, or null if the
 * error is not a recognised Prisma error (caller falls back to a 500).
 */
export function mapPrismaError(error: unknown): AppError | null {
  if (error instanceof Prisma.PrismaClientValidationError) {
    return new AppError(400, "VALIDATION_ERROR", conciseValidationMessage(error.message));
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002": {
        const target = error.meta?.target;
        const fields = Array.isArray(target) ? target.join(", ") : String(target ?? "field");
        return new AppError(409, "CONFLICT", `A record with the same ${fields} already exists.`);
      }
      case "P2025":
        return new AppError(404, "NOT_FOUND", "The requested record was not found.");
      case "P2003":
        return new AppError(400, "VALIDATION_ERROR", "A referenced related record does not exist.");
      case "P2000":
        return new AppError(400, "VALIDATION_ERROR", "A field value is too long.");
      case "P2011":
        return new AppError(400, "VALIDATION_ERROR", "A required field is missing.");
      default:
        return new AppError(400, "VALIDATION_ERROR", "The request could not be processed.");
    }
  }

  if (error instanceof Prisma.PrismaClientUnknownRequestError) {
    return new AppError(400, "VALIDATION_ERROR", "The request could not be processed.");
  }

  return null;
}

/** Body-parser throws a SyntaxError with `type: "entity.parse.failed"` on malformed JSON. */
export function isBodyParseError(error: unknown): boolean {
  return (
    error instanceof SyntaxError &&
    typeof (error as unknown as { type?: unknown }).type === "string" &&
    (error as unknown as { type: string }).type === "entity.parse.failed"
  );
}

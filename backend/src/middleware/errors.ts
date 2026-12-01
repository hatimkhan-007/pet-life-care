import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../utils/errors";

export const notFoundHandler: RequestHandler = (_req, res) => res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
  const e = err as { type?: string; code?: string; name?: string };
  if (e.type === "entity.too.large") return res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Request body too large" } });
  if (e.type === "entity.parse.failed") return res.status(400).json({ error: { code: "BAD_JSON", message: "Malformed JSON" } });
  if (e.name === "MulterError") return res.status(400).json({ error: { code: "UPLOAD_ERROR", message: "Upload rejected (file too large or unexpected field)" } });
  // Never leak internals.
  console.error("Unhandled error:", err);
  res.status(500).json({ error: { code: "INTERNAL", message: "Something went wrong. Please try again." } });
};

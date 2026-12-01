import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { AppError } from "../utils/errors";

type Part = "body" | "query" | "params";
export const validate = (schema: ZodTypeAny, part: Part = "body") => (req: Request, _res: Response, next: NextFunction) => {
  const r = schema.safeParse(req[part]);
  if (!r.success) {
    return next(new AppError(422, "VALIDATION_ERROR", "Please check the highlighted fields", r.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }))));
  }
  (req as any)[part === "query" ? "validatedQuery" : part] = r.data;
  next();
};
export const q = (req: Request) => (req as any).validatedQuery;

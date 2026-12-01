import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { ah } from "../../utils/asyncHandler";
import { validate } from "../../middleware/validate";
import { requirePermission } from "../../middleware/auth";
import { blogSchema, categorySchema, reviewModerationSchema, serviceSchema } from "../../validators/admin";
import { audit } from "../../services/audit";
import { conflict, notFound } from "../../utils/errors";

export const contentRouter = Router();
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 100) || "item";
async function uniqueSlug(model: "service" | "blogPost", base: string, ignoreId?: string) {
  let slug = base, n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await (prisma[model] as any).findFirst({ where: { slug, ...(ignoreId ? { id: { not: ignoreId } } : {}) } })) slug = `${base}-${++n}`;
  return slug;
}

// Services
contentRouter.get("/services", requirePermission("services:manage"), ah(async (_req, res) => res.json(await prisma.service.findMany({ where: { deletedAt: null }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }))));
contentRouter.post("/services", requirePermission("services:manage"), validate(serviceSchema), ah(async (req, res) => {
  const slug = await uniqueSlug("service", req.body.slug ?? slugify(req.body.name));
  const s = await prisma.service.create({ data: { ...req.body, slug } });
  await audit(req, "service.created", "Service", s.id); res.status(201).json(s);
}));
contentRouter.put("/services/:id", requirePermission("services:manage"), validate(serviceSchema), ah(async (req, res) => {
  const id = String(req.params.id);
  const slug = await uniqueSlug("service", req.body.slug ?? slugify(req.body.name), id);
  const s = await prisma.service.update({ where: { id }, data: { ...req.body, slug } });
  await audit(req, "service.updated", "Service", id); res.json(s);
}));
contentRouter.delete("/services/:id", requirePermission("services:manage"), ah(async (req, res) => {
  const id = String(req.params.id);
  if (await prisma.appointment.count({ where: { serviceId: id, status: { in: ["PENDING", "CONFIRMED"] } } })) throw conflict("This service has upcoming appointments. Deactivate it instead.");
  await prisma.service.update({ where: { id }, data: { deletedAt: new Date(), isActive: false, isPublished: false } });
  await audit(req, "service.deleted", "Service", id); res.status(204).end();
}));

// Blog
contentRouter.get("/blog", requirePermission("blog:manage"), ah(async (_req, res) => res.json(await prisma.blogPost.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, include: { category: true } }))));
contentRouter.get("/blog/categories", requirePermission("blog:manage"), ah(async (_req, res) => res.json(await prisma.blogCategory.findMany({ orderBy: { name: "asc" } }))));
contentRouter.post("/blog/categories", requirePermission("blog:manage"), validate(categorySchema), ah(async (req, res) => {
  const c = await prisma.blogCategory.create({ data: { ...req.body, slug: req.body.slug ?? slugify(req.body.name) } });
  await audit(req, "blog_category.created", "BlogCategory", c.id); res.status(201).json(c);
}));
contentRouter.post("/blog", requirePermission("blog:manage"), validate(blogSchema), ah(async (req, res) => {
  const slug = await uniqueSlug("blogPost", req.body.slug ?? slugify(req.body.title));
  const p = await prisma.blogPost.create({ data: { ...req.body, slug, authorId: req.auth!.userId, publishedAt: req.body.status === "PUBLISHED" ? new Date() : null } });
  await audit(req, "blog.created", "BlogPost", p.id); res.status(201).json(p);
}));
contentRouter.put("/blog/:id", requirePermission("blog:manage"), validate(blogSchema), ah(async (req, res) => {
  const id = String(req.params.id);
  const cur = await prisma.blogPost.findFirst({ where: { id, deletedAt: null } });
  if (!cur) throw notFound("Article not found");
  const slug = await uniqueSlug("blogPost", req.body.slug ?? cur.slug, id);
  const p = await prisma.blogPost.update({ where: { id }, data: { ...req.body, slug, publishedAt: req.body.status === "PUBLISHED" ? cur.publishedAt ?? new Date() : null } });
  await audit(req, "blog.updated", "BlogPost", id); res.json(p);
}));
contentRouter.delete("/blog/:id", requirePermission("blog:manage"), ah(async (req, res) => {
  await prisma.blogPost.update({ where: { id: String(req.params.id) }, data: { deletedAt: new Date(), status: "DRAFT" } });
  await audit(req, "blog.deleted", "BlogPost", String(req.params.id)); res.status(204).end();
}));

// Reviews & messages
contentRouter.get("/reviews", requirePermission("reviews:moderate"), ah(async (req, res) => res.json(await prisma.review.findMany({ where: req.query.status ? { status: String(req.query.status) as any } : {}, orderBy: { createdAt: "desc" }, take: 200 }))));
contentRouter.patch("/reviews/:id", requirePermission("reviews:moderate"), validate(reviewModerationSchema), ah(async (req, res) => {
  const r = await prisma.review.update({ where: { id: String(req.params.id) }, data: { status: req.body.status, moderatedById: req.auth!.userId, moderatedAt: new Date() } });
  await audit(req, "review.moderated", "Review", r.id, { status: r.status }); res.json(r);
}));
const msgStatus = z.object({ status: z.enum(["NEW", "READ", "ARCHIVED"]) });
contentRouter.get("/messages", requirePermission("messages:manage"), ah(async (_req, res) => res.json(await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 }))));
contentRouter.patch("/messages/:id", requirePermission("messages:manage"), validate(msgStatus), ah(async (req, res) => res.json(await prisma.contactMessage.update({ where: { id: String(req.params.id) }, data: { status: req.body.status } }))));
contentRouter.get("/notifications", requirePermission("dashboard:read"), ah(async (_req, res) => res.json(await prisma.notification.findMany({ where: { channel: "IN_APP" }, orderBy: { createdAt: "desc" }, take: 30 }))));

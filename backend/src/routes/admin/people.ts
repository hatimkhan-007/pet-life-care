import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db";
import { ah } from "../../utils/asyncHandler";
import { validate, q } from "../../middleware/validate";
import { can, requirePermission } from "../../middleware/auth";
import { customerSchema, petSchema } from "../../validators/admin";
import { pagination } from "../../validators/common";
import { audit } from "../../services/audit";
import { conflict, notFound } from "../../utils/errors";

export const peopleRouter = Router();
const listQ = pagination.extend({ q: z.string().trim().max(100).optional() });

peopleRouter.get("/customers", requirePermission("customers:read"), validate(listQ, "query"), ah(async (req, res) => {
  const { page, pageSize, q: term } = q(req);
  const where: any = { deletedAt: null, ...(term ? { OR: [{ fullName: { contains: term, mode: "insensitive" } }, { phone: { contains: term.replace(/\D/g, "") || "~~~" } }, { email: { contains: term, mode: "insensitive" } }] } : {}) };
  const [total, items] = await Promise.all([prisma.customer.count({ where }), prisma.customer.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { _count: { select: { pets: true, appointments: true } } } })]);
  res.json({ total, page, pageSize, items });
}));
peopleRouter.get("/customers/:id", requirePermission("customers:read"), ah(async (req, res) => {
  const c = await prisma.customer.findFirst({ where: { id: String(req.params.id), deletedAt: null }, include: { pets: { where: { deletedAt: null }, select: { id: true, name: true, species: true, breed: true, gender: true } }, appointments: { orderBy: { startsAt: "desc" }, take: 20, include: { service: { select: { name: true } }, pet: { select: { name: true } } } } } });
  if (!c) throw notFound("Customer not found");
  res.json(c);
}));
peopleRouter.post("/customers", requirePermission("customers:write"), validate(customerSchema), ah(async (req, res) => {
  if (await prisma.customer.findUnique({ where: { phone: req.body.phone } })) throw conflict("A customer with this phone number already exists", "DUPLICATE_PHONE");
  const c = await prisma.customer.create({ data: req.body });
  await audit(req, "customer.created", "Customer", c.id);
  res.status(201).json(c);
}));
peopleRouter.put("/customers/:id", requirePermission("customers:write"), validate(customerSchema), ah(async (req, res) => {
  const id = String(req.params.id);
  const dup = await prisma.customer.findFirst({ where: { phone: req.body.phone, id: { not: id } } });
  if (dup) throw conflict("Another customer already uses this phone number", "DUPLICATE_PHONE");
  const c = await prisma.customer.update({ where: { id }, data: req.body });
  await audit(req, "customer.updated", "Customer", id);
  res.json(c);
}));
peopleRouter.delete("/customers/:id", requirePermission("customers:write"), ah(async (req, res) => {
  const id = String(req.params.id);
  const active = await prisma.appointment.count({ where: { customerId: id, status: { in: ["PENDING", "CONFIRMED"] } } });
  if (active) throw conflict("Cancel this customer's active appointments first");
  await prisma.customer.update({ where: { id }, data: { deletedAt: new Date(), status: "INACTIVE" } }); // soft delete keeps history
  await audit(req, "customer.deleted", "Customer", id);
  res.status(204).end();
}));

const stripNotes = (req: any, p: any) => (can(req, "pets:notes") ? p : { ...p, careNotes: undefined });
peopleRouter.get("/pets", requirePermission("pets:read"), validate(listQ.extend({ customerId: z.string().uuid().optional() }), "query"), ah(async (req, res) => {
  const { page, pageSize, q: term, customerId } = q(req);
  const where: any = { deletedAt: null, ...(customerId ? { customerId } : {}), ...(term ? { name: { contains: term, mode: "insensitive" } } : {}) };
  const [total, items] = await Promise.all([prisma.pet.count({ where }), prisma.pet.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { customer: { select: { id: true, fullName: true } } } })]);
  res.json({ total, page, pageSize, items: items.map((p) => stripNotes(req, p)) });
}));
peopleRouter.get("/pets/:id", requirePermission("pets:read"), ah(async (req, res) => {
  const p = await prisma.pet.findFirst({ where: { id: String(req.params.id), deletedAt: null }, include: { customer: { select: { id: true, fullName: true } }, appointments: { orderBy: { startsAt: "desc" }, take: 20, include: { service: { select: { name: true } } } } } });
  if (!p) throw notFound("Pet not found");
  res.json(stripNotes(req, p));
}));
peopleRouter.post("/pets", requirePermission("pets:write"), validate(petSchema), ah(async (req, res) => {
  const d = { ...req.body, dateOfBirth: req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : null };
  if (!can(req, "pets:notes")) delete d.careNotes;
  const p = await prisma.pet.create({ data: d });
  await audit(req, "pet.created", "Pet", p.id);
  res.status(201).json(stripNotes(req, p));
}));
peopleRouter.put("/pets/:id", requirePermission("pets:write"), validate(petSchema), ah(async (req, res) => {
  const d = { ...req.body, dateOfBirth: req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : null };
  if (!can(req, "pets:notes")) delete d.careNotes; // staff without clinical-notes permission cannot overwrite them
  const p = await prisma.pet.update({ where: { id: String(req.params.id) }, data: d });
  await audit(req, "pet.updated", "Pet", p.id);
  res.json(stripNotes(req, p));
}));
peopleRouter.delete("/pets/:id", requirePermission("pets:write"), ah(async (req, res) => {
  const id = String(req.params.id);
  if (await prisma.appointment.count({ where: { petId: id, status: { in: ["PENDING", "CONFIRMED"] } } })) throw conflict("Cancel this pet's active appointments first");
  await prisma.pet.update({ where: { id }, data: { deletedAt: new Date() } });
  await audit(req, "pet.deleted", "Pet", id);
  res.status(204).end();
}));

/** Usage: ADMIN_EMAIL=you@clinic.com ADMIN_PASSWORD='...' npm run create-admin  (password never printed) */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { strongPassword } from "../validators/auth";

const prisma = new PrismaClient();
(async () => {
  const email = process.env.ADMIN_EMAIL?.toLowerCase(), pw = process.env.ADMIN_PASSWORD;
  if (!email || !pw) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
  const ok = strongPassword.safeParse(pw);
  if (!ok.success) throw new Error("Weak password: " + ok.error.issues.map((i) => i.message).join(", "));
  const role = await prisma.role.findUnique({ where: { name: "SUPER_ADMIN" } });
  if (!role) throw new Error("Run `npm run seed` first");
  await prisma.user.upsert({ where: { email }, update: { passwordHash: await bcrypt.hash(pw, 12), isActive: true, failedLogins: 0, lockedUntil: null }, create: { email, fullName: "Clinic Administrator", passwordHash: await bcrypt.hash(pw, 12), roles: { create: [{ roleId: role.id }] } } });
  console.log(`Super admin ready: ${email}`);
})().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => prisma.$disconnect());

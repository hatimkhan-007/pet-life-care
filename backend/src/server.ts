import { loadEnv } from "./config/env";
import { createApp } from "./app";
import { prisma } from "./db";

const env = loadEnv();
const app = createApp(env);
const server = app.listen(env.PORT, () => console.log(`Pet Life Care API listening on :${env.PORT} (${env.NODE_ENV})`));

// Housekeeping: purge expired sessions / used reset tokens hourly.
setInterval(() => { void prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => undefined); void prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => undefined); }, 3600_000).unref();

const shutdown = () => server.close(async () => { await prisma.$disconnect(); process.exit(0); });
process.on("SIGTERM", shutdown); process.on("SIGINT", shutdown);

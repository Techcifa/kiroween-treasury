import { PrismaClient } from "@prisma/client";
import { PrismaTreasuryRepository, Treasury } from "@treasury/skeleton/services";
import { CONFIG } from "./rules.config";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export const repo = new PrismaTreasuryRepository(prisma);

/** The one and only money-moving path. */
export const treasury = new Treasury(repo, {
  rules: CONFIG.rules,
  approverRoles: [...CONFIG.approverRoles],
  depositorRoles: [...CONFIG.depositorRoles],
});

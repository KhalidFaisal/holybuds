import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

const connectionString =
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL;

const isProduction = process.env.NODE_ENV === 'production';

const pool =
  globalForPrisma.pgPool ||
  new Pool({
    connectionString,
    max: Number(process.env.PG_POOL_MAX) || (isProduction ? 3 : 5),
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: true,
  });

if (!globalForPrisma.pgPool) {
  pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err.message);
  });
  globalForPrisma.pgPool = pool;
}

const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({ adapter: new PrismaPg(pool) });

if (!globalForPrisma.prisma) {
  globalForPrisma.prisma = prisma;
}

export default prisma;

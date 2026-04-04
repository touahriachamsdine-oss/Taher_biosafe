import { PrismaClient } from '@prisma/client';
import { Pool, neonConfig } from '@neondatabase/serverless';
import { PrismaNeon } from '@prisma/adapter-neon';
import * as dotenv from 'dotenv';
import path from 'path';

// Load .env file explicitly
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// Stability: Use neonConfig.poolQueryViaFetch = true if WebSockets fail in some environments
// neonConfig.poolQueryViaFetch = true; 

const prismaClientSingleton = () => {
    const url = process.env.DATABASE_URL;

    if (!url) {
        console.warn("[DB] DATABASE_URL is not set. Using local fallback for initialization only.");
    }

    const pool = new Pool({ connectionString: url });
    const adapter = new PrismaNeon(pool as any);

    // In Prisma 7, the adapter handles the actual connection.
    return new PrismaClient({ adapter });
};

declare global {
    var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma;

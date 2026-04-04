import { PrismaClient } from '@prisma/client';
import { Pool } from '@neondatabase/serverless';
import { PrismaNeon } from '@prisma/adapter-neon';
import { scryptSync, randomBytes } from "crypto";

// Password Hashing (copied to be self-contained)
function hashPassword(password: string): string {
    const salt = randomBytes(16).toString("hex");
    const derivedKey = scryptSync(password, salt, 64);
    return `${salt}:${derivedKey.toString("hex")}`;
}

async function main() {
    const connectionString = "postgresql://neondb_owner:npg_sklZWh4ENb9u@ep-morning-wildflower-aj5p7zuw-pooler.c-3.us-east-2.aws.neon.tech/neondb?sslmode=require";

    console.log("[DIRECT-SEED] Initializing clean Pool...");
    const pool = new Pool({ connectionString });
    const adapter = new PrismaNeon(pool as any);
    const prisma = new PrismaClient({ adapter });

    const email = "ghanou_ghani98@hotmail.fr";
    const password = "ghanou_ghani98@hotmail.fr";
    const name = "Admin";

    console.log(`[DIRECT-SEED] Seeding admin: ${email}...`);

    const hashedPassword = hashPassword(password);

    try {
        const user = await prisma.user.upsert({
            where: { email },
            update: {
                password: hashedPassword,
                role: "admin",
                name,
            },
            create: {
                email,
                password: hashedPassword,
                role: "admin",
                name,
            },
        });
        console.log(`[DIRECT-SEED] Success! Admin ID: ${user.id}`);
    } catch (err) {
        console.error("[DIRECT-SEED] Database error:", err);
    } finally {
        await prisma.$disconnect();
    }
}

main();

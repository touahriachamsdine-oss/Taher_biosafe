import prisma from "../src/lib/db";
import { hashPassword } from "../src/lib/password";

async function main() {
    const email = "ghanou_ghani98@hotmail.fr";
    const password = "ghanou_ghani98@hotmail.fr";
    const name = "Admin";

    console.log(`[SEED] Seeding admin user: ${email}...`);

    const hashedPassword = hashPassword(password);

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

    console.log(`[SEED] Success! Admin user created/updated with ID: ${user.id}`);
}

main()
    .catch((e) => {
        console.error("[SEED] Error seeding admin:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

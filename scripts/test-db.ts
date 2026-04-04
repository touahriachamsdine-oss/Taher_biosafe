import prisma from "../src/lib/db";

async function testConnection() {
    try {
        console.log("Attempting to connect to database...");
        const userCount = await prisma.user.count();
        console.log("Connection successful! User count:", userCount);
        process.exit(0);
    } catch (error: any) {
        console.error("Database connection failed!");
        console.error("Error:", error.message);
        if (error.stack) console.error("Stack:", error.stack);
        process.exit(1);
    }
}

testConnection();

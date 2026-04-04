import { auth } from "../src/lib/auth";
import "dotenv/config";

async function createAdmin() {
    const email = "ghanou_ghani98@hotmail.fr";
    const password = "ghanou_ghani98@hotmail.fr";
    const name = "Admin User";

    try {
        console.log(`Attempting to creating admin user: ${email}...`);

        const result = await auth.api.signUpEmail({
            body: {
                email,
                password,
                name,
                role: "admin",
            }
        });

        console.log("Admin user creation result:", JSON.stringify(result, null, 2));
    } catch (error: any) {
        console.error("Error creating admin user:", error);
        console.error("Error Details:", JSON.stringify(error, null, 2));
    }
}

createAdmin();

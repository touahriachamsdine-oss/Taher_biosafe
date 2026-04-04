import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { verifyPassword, createSession } from "@/lib/auth-server";

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
    try {
        const { email, password, role } = await req.json();

        console.log(`[AUTH] Login attempt for: ${email || role || 'unknown'}`);

        // MVP BYPASS LOGIC: If a role is provided, skip password check
        if (role) {
            console.log(`[AUTH] MVP Bypass triggered for role: ${role}`);

            // Map demo users
            const demoUsers: Record<string, any> = {
                admin: { email: 'ghanou_ghani98@hotmail.fr', name: 'Demo Admin' },
                customer: { email: 'customer@demo.com', name: 'Demo Customer' },
                driver: { email: 'driver@demo.com', name: 'Demo Driver' }
            };

            const demoData = demoUsers[role];
            if (!demoData) {
                return NextResponse.json({ error: 'Invalid demo role' }, { status: 400 });
            }

            // Find or create the demo user in the database to ensure session works with Prisma
            let user = await prisma.user.findUnique({
                where: { email: demoData.email }
            });

            if (!user) {
                user = await prisma.user.create({
                    data: {
                        email: demoData.email,
                        name: demoData.name,
                        role: role as any,
                        // Dummy password hash
                        password: 'DEMO_ACCOUNT_PASSWORD'
                    }
                });
            }

            // Create session
            await createSession(user.id);

            return NextResponse.json({
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                }
            });
        }

        // Standard logic
        if (!email || !password) {
            return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
        }

        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user || !user.password) {
            console.log(`[AUTH] User not found or has no password: ${email}`);
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        const isPasswordValid = await verifyPassword(password, user.password);

        if (!isPasswordValid) {
            console.log(`[AUTH] Invalid password for user: ${email}`);
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 403 });
        }

        // Create session
        await createSession(user.id);

        return NextResponse.json({
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
            }
        });
    } catch (error: any) {
        console.error('[AUTH] Login error detailed:', {
            message: error.message,
            stack: error.stack,
            code: error.code
        });
        return NextResponse.json({
            error: 'Internal server error',
            details: error.message
        }, { status: 500 });
    }
}

import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import prisma from '@/lib/db';

export async function GET() {
    try {
        // In a real app, you'd use the server-side session check
        // For now, let's assume we can get the session from headers or cookies
        // Better Auth handles this via session token

        // We'll use a placeholder for now and implement full verification later
        // or just rely on the client passing the user ID for this prototype

        // Actually, Better Auth provides a way to get session on server
        // But since I haven't fully configured the server-side Better Auth yet,
        // let's create a simple version.

        return NextResponse.json({ error: 'Not implemented' }, { status: 501 });
    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const { id, email, name, role, tier } = await request.json();

        if (!id || !email) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const user = await prisma.user.upsert({
            where: { id },
            update: {
                name: name || undefined,
                email,
                role: role || undefined,
                tier: tier || undefined,
            },
            create: {
                id,
                email,
                name: name || email.split('@')[0],
                role: role || 'customer',
                tier: tier || 'standard',
            },
        });

        return NextResponse.json(user);
    } catch (error: any) {
        console.error('Error syncing profile:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

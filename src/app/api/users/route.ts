// src/app/api/users/route.ts
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import prisma from '@/lib/db';
import { getCurrentUser } from '@/lib/auth-server';

export async function GET(request: Request) {
    try {
        const user = await getCurrentUser();

        if (!user || (user.role !== 'admin' && user.role !== 'owner')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const role = searchParams.get('role');

        const users = await prisma.user.findMany({
            where: role ? { role: role as any } : {},
            orderBy: { createdAt: 'desc' },
        });

        return NextResponse.json(users);
    } catch (error: any) {
        console.error('❌ Error fetching users:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}

// src/app/api/users/route.ts
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import prisma from '@/lib/db';

export async function GET(request: Request) {
    try {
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

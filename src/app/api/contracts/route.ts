// src/app/api/contracts/route.ts
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import prisma from '@/lib/db';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '50');
        const customerId = searchParams.get('customerId');

        const where: any = {};
        if (status && status !== 'all') where.status = status;
        if (customerId) where.customerId = customerId;

        const contracts = await prisma.contract.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            take: limit,
        });

        return NextResponse.json(contracts);
    } catch (error: any) {
        console.error('❌ Error fetching contracts:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}

// src/app/api/pickups/route.ts
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import prisma from '@/lib/db';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '50');
        const customerId = searchParams.get('customerId');
        const driverId = searchParams.get('driverId');
        const status = searchParams.get('status');

        const where: any = {};
        if (customerId) where.customerId = customerId;
        if (driverId) where.driverId = driverId;
        if (status && status !== 'all') where.status = status;

        const pickups = await prisma.pickupOrder.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            take: limit,
        });

        return NextResponse.json(pickups);
    } catch (error: any) {
        console.error('❌ Error fetching pickups:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const pickup = await prisma.pickupOrder.create({
            data: {
                ...body,
                preferredDate: new Date(body.preferredDate),
                createdAt: new Date(),
                updatedAt: new Date(),
            },
        });

        return NextResponse.json(pickup);
    } catch (error: any) {
        console.error('❌ Error creating pickup:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const { id, ...updates } = body;

        if (!id) {
            return NextResponse.json({ error: 'Pickup ID is required' }, { status: 400 });
        }

        const pickup = await prisma.pickupOrder.update({
            where: { id },
            data: {
                ...updates,
                updatedAt: new Date(),
                // Ensure dates are correctly handled if they come as strings
                preferredDate: updates.preferredDate ? new Date(updates.preferredDate) : undefined,
                actualPickupDate: updates.actualPickupDate ? new Date(updates.actualPickupDate) : undefined,
            },
        });

        return NextResponse.json(pickup);
    } catch (error: any) {
        console.error('❌ Error updating pickup:', error);
        return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
    }
}

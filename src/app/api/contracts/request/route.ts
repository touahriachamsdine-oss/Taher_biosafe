// src/app/api/contracts/request/route.ts
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import prisma from '@/lib/db';
import type { ContractStatus } from '@/types';

// Helper function to decode a simple base64-encoded JWT payload.
// In a real high-security app, you'd use Better Auth's session check.
function decodeJwtPayload(token: string): any {
  try {
    const payloadBase64 = token.split('.')[1];
    const decodedJson = atob(payloadBase64);
    return JSON.parse(decodedJson);
  } catch (e) {
    console.error("Error decoding JWT payload:", e);
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized: No token provided' }, { status: 401 });
    }
    const idToken = authorization.split('Bearer ')[1];

    const decodedToken = decodeJwtPayload(idToken);

    if (!decodedToken) {
      return NextResponse.json({ error: 'Unauthorized: Invalid token' }, { status: 401 });
    }

    const uid = decodedToken.sub || decodedToken.user_id || decodedToken.id || decodedToken.session_id; // Added common session ID keys
    const email = decodedToken.email;

    if (!uid) {
      return NextResponse.json({ error: 'Unauthorized: Invalid session' }, { status: 401 });
    }

    const formData = await request.json();

    const contract = await prisma.contract.create({
      data: {
        customerId: uid,
        customerEmail: email,
        status: 'requested' as ContractStatus,
        requestedDate: new Date(),
        customerName: formData.contactPerson || null,
        contactTitle: formData.contactTitle || null,
        companyName: formData.companyName || null,
        address: formData.address || null,
        city: formData.city || null,
        serviceDescription: formData.serviceDescription || '',
        tier: formData.requestedTier || 'standard',
        customerSignature: formData.customerSignature || null,
        archived: false,
        notes: null,
      }
    });

    console.log(`✅ New contract request created with ID: ${contract.id}`);

    return NextResponse.json({ message: 'Contract request submitted successfully', contractId: contract.id }, { status: 201 });

  } catch (error: any) {
    console.error('❌ Error creating contract request:', error);
    return NextResponse.json({ error: 'Internal Server Error', details: error.message }, { status: 500 });
  }
}

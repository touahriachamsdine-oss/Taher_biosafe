// src/app/api/contracts/approve/route.ts
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import prisma from '@/lib/db';
import axios from 'axios';
import type { ContractStatus } from '@/types';

// Helper function to decode a simple base64-encoded JWT payload.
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
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const { contractId } = body;

  // 1. Authenticate and Authorize Admin
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized: No token provided' }, { status: 401 });
  }
  const idToken = authorization.split('Bearer ')[1];

  const decodedToken = decodeJwtPayload(idToken);

  if (!decodedToken) {
    return NextResponse.json({ error: 'Unauthorized: Invalid token' }, { status: 401 });
  }

  const userRole = decodedToken.role;
  const userId = decodedToken.user_id || decodedToken.sub || decodedToken.id;

  if (!['admin', 'owner'].includes(userRole)) {
    return NextResponse.json({ error: 'Forbidden: User is not an admin' }, { status: 403 });
  }

  if (!contractId) {
    return NextResponse.json({ error: 'Contract ID is required' }, { status: 400 });
  }

  try {
    // 2. Lock the document via Prisma Transaction
    const contract = await prisma.$transaction(async (tx: any) => {
      const c = await tx.contract.findUnique({
        where: { id: contractId }
      });

      if (!c) throw { status: 404, message: 'Contract not found' };

      if (!['requested', 'failed'].includes(c.status)) {
        throw { status: 409, message: 'Conflict: This contract has already been processed.' };
      }

      return await tx.contract.update({
        where: { id: contractId },
        data: { status: 'approving', lastError: null, approvedBy: userId }
      });
    });

    console.log(`[Transaction Success] Contract ${contractId} is now locked.`);

    // 3. Prepare the PandaDoc Payload
    const { PANDADOC_API_KEY, PANDADOC_API_BASE_URL, PANDADOC_TEMPLATE_ID, PANDADOC_OWNER_EMAIL } = process.env;
    if (!PANDADOC_API_KEY || !PANDADOC_API_BASE_URL || !PANDADOC_TEMPLATE_ID || !PANDADOC_OWNER_EMAIL) {
      throw new Error("Server configuration error: PandaDoc environment variables are missing.");
    }

    const recipients = [
      {
        email: contract.customerEmail,
        first_name: contract.customerName?.split(' ')[0] || 'Valued',
        last_name: contract.customerName?.split(' ').slice(1).join(' ') || 'Customer',
        role: "Client",
        signing_order: 1,
      },
      {
        email: PANDADOC_OWNER_EMAIL,
        first_name: "AbdelGhani",
        last_name: "Merghadi",
        role: "Owner",
        signing_order: 2,
      },
    ];

    const fields = {
      "Client.Name": { "value": contract.customerName },
      "Client.Company": { "value": contract.companyName },
      "Client.Address": { "value": contract.address },
      "Date.Now": { "value": new Date().toLocaleDateString('en-US') },
      "Client.Activity.Type": { "value": contract.serviceDescription }
    };

    const pandaDocPayload = {
      name: `Service Contract - ${contract.companyName || contractId}`,
      template_uuid: PANDADOC_TEMPLATE_ID,
      recipients,
      fields,
      metadata: { pg_contract_id: contractId },
      tags: ["api-generated", contract.tier || "standard"],
    };

    // 4. Create the document in PandaDoc
    console.log("🐼 Sending this payload to PandaDoc:", JSON.stringify(pandaDocPayload, null, 2));
    const createDocResponse = await axios.post(`${PANDADOC_API_BASE_URL}/public/v1/documents`, pandaDocPayload, {
      headers: { 'Authorization': `API-Key ${PANDADOC_API_KEY}`, 'Content-Type': 'application/json' },
      timeout: 15000
    });
    const documentId = createDocResponse.data.id;
    console.log(`[PandaDoc] Created document with ID: ${documentId}.`);

    // 5. Poll for readiness and send
    const maxRetries = 10;
    const delay = 2500;
    let documentSent = false;

    for (let i = 0; i < maxRetries; i++) {
      await new Promise(r => setTimeout(r, delay));
      const detailsResponse = await axios.get(`${PANDADOC_API_BASE_URL}/public/v1/documents/${documentId}/details`, {
        headers: { 'Authorization': `API-Key ${PANDADOC_API_KEY}` }
      });
      const currentStatus = detailsResponse.data.status;
      console.log(`[Polling Attempt ${i + 1}/${maxRetries}] Document status is: ${currentStatus}`);

      if (currentStatus === 'document.draft') {
        console.log(`🚀 Document is ready! Attempting to send...`);
        await axios.post(`${PANDADOC_API_BASE_URL}/public/v1/documents/${documentId}/send`, {
          message: 'Please review and sign the service contract.',
          subject: `Action Required: Service Contract for ${contract.companyName}`,
        }, { headers: { 'Authorization': `API-Key ${PANDADOC_API_KEY}` } });
        console.log(`✅ Document sent successfully!`);
        documentSent = true;
        break;
      }
    }

    if (!documentSent) {
      throw new Error(`Document ${documentId} was not ready to be sent after ${maxRetries} attempts.`);
    }

    // 6. Update Database with the final success state
    await prisma.contract.update({
      where: { id: contractId },
      data: {
        status: 'awaiting_signatures' as ContractStatus,
        pandaDocId: documentId,
      }
    });

    return NextResponse.json({ message: 'Contract approved and processed successfully!', pandaDocId: documentId }, { status: 200 });

  } catch (error: any) {
    // 7. Catch any errors and update Database
    const errorMessage = error.response?.data?.detail || error.message;
    console.error(`❌ [FATAL] Flow failed for contract ${contractId}:`, errorMessage);

    try {
      await prisma.contract.update({
        where: { id: contractId },
        data: { status: 'failed' as ContractStatus, lastError: errorMessage }
      });
    } catch (dbError) {
      console.error("Failed to update error status in DB:", dbError);
    }

    const status = (axios.isAxiosError(error) && error.response?.status) || (error.status) || 500;
    return NextResponse.json({ error: "Failed to process contract.", details: errorMessage }, { status });
  }
}

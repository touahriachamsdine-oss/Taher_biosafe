import { NextRequest, NextResponse } from "next/server";
import { deleteSession } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
    try {
        await deleteSession();
        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("[AUTH] Logout error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

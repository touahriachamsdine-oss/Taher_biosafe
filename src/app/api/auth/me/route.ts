import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-server";
import { cookies } from "next/headers";

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        const cookieStore = await cookies();
        const sessionCookie = cookieStore.get("auth_session");
        console.log(`[AUTH] Checking session. Cookie present: ${!!sessionCookie}`);

        const user = await getCurrentUser();
        if (!user) {
            return NextResponse.json({ user: null });
        }
        return NextResponse.json({
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                name: user.name,
                avatarUrl: user.avatarUrl,
                tier: user.tier
            }
        });
    } catch (error: any) {
        console.error("[AUTH] Me error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

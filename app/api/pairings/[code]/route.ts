import type { NextRequest, NextResponse } from "next/server";
import { clientOf, handle, readJson, signalDeps } from "@/lib/signal/http";
import { isObj } from "@/lib/signal/guards";
import { deletePairing, resolvePairing } from "@/lib/signal/service";

/** Das Handy löst einen eingetippten Code auf: → { room }. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/pairings/[code]">): Promise<NextResponse> {
  return handle(async () => {
    const { code } = await ctx.params;
    return { body: await resolvePairing(signalDeps(), code, clientOf(request)) };
  });
}

/** ColinTV beendet die Kopplung: { room } muss zum Code passen. */
export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/pairings/[code]">): Promise<NextResponse> {
  return handle(async () => {
    const { code } = await ctx.params;
    const body = await readJson(request);
    await deletePairing(signalDeps(), code, isObj(body) ? body.room : null);
    return { body: { ok: true }, status: 202 };
  });
}

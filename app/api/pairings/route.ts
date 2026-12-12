import type { NextRequest, NextResponse } from "next/server";
import { clientOf, handle, readJson, signalDeps } from "@/lib/signal/http";
import { createPairing } from "@/lib/signal/service";
import { isObj } from "@/lib/signal/guards";

/** ColinTV holt einen Zahlencode: { room } → { code, ttl }. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  return handle(async () => {
    const body = await readJson(request);
    const room = isObj(body) ? body.room : null;
    return { body: await createPairing(signalDeps(), room, clientOf(request)), status: 201 };
  });
}

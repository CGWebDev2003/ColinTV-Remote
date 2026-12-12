import type { NextRequest, NextResponse } from "next/server";
import { clientOf, handle, readText, signalDeps } from "@/lib/signal/http";
import { MESSAGE_MAX_BYTES, postMessage, readMessages } from "@/lib/signal/service";

/** Briefkasten lesen: → { messages: [{ age, message }] }. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/mailbox/[box]">): Promise<NextResponse> {
  return handle(async () => {
    const { box } = await ctx.params;
    return { body: await readMessages(signalDeps(), box) };
  });
}

/** Nachricht einwerfen (Verbindungsangebot, Antwort oder Absage, als JSON). */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/mailbox/[box]">): Promise<NextResponse> {
  return handle(async () => {
    const { box } = await ctx.params;
    await postMessage(signalDeps(), box, await readText(request, MESSAGE_MAX_BYTES), clientOf(request));
    return { body: { ok: true }, status: 202 };
  });
}

// The online booking link (S10). Visitors: GET (open times) and POST (book).
// The owner's dashboard, with `Authorization: Bearer <ownerKey>`: PUT (sync) and DELETE (turn off).
import { book, getBookingDb, publish, revoke, view, type Result } from "@/server/booking-link";
import { getCounter, visitorHash } from "@/server/limits";

const reply = ({ status, body }: Result) =>
  status === 204 ? new Response(null, { status, headers: { "Cache-Control": "no-store" } }) : Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const ownerKey = (request: Request) => request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1] ?? "";
const todayUtc = () => new Date().toISOString().slice(0, 10);

async function safely(name: string, run: () => Promise<Result>) {
  try {
    return reply(await run());
  } catch (e) {
    console.error(`[book] ${name} failed:`, e instanceof Error ? e.message : e);
    return Response.json({ error: "Booking is unavailable right now. Please try again soon.", code: "unavailable" }, { status: 503 });
  }
}

export async function GET(_request: Request, ctx: RouteContext<"/api/book/[token]">) {
  const { token } = await ctx.params;
  return safely("view", () => view({ db: getBookingDb(), token, today: todayUtc() }));
}

export async function POST(request: Request, ctx: RouteContext<"/api/book/[token]">) {
  const { token } = await ctx.params;
  const body = await request.json().catch(() => null);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return safely("book", () =>
    book({ db: getBookingDb(), counter: getCounter(), visitor: visitorHash(ip, "book"), token, body, today: todayUtc(), now: new Date() }),
  );
}

export async function PUT(request: Request, ctx: RouteContext<"/api/book/[token]">) {
  const { token } = await ctx.params;
  const body = await request.json().catch(() => null);
  return safely("publish", () => publish({ db: getBookingDb(), token, ownerKey: ownerKey(request), body }));
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/book/[token]">) {
  const { token } = await ctx.params;
  return safely("revoke", () => revoke({ db: getBookingDb(), token, ownerKey: ownerKey(request) }));
}

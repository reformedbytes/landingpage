import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const clientId = process.env.FIREMAP_ACCESS_CLIENT_ID;
    const clientSecret = process.env.FIREMAP_ACCESS_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new Error("FireMap Access service credentials are missing");
    }
    const response = await fetch(
      process.env.FIREMAP_STATUS_URL ??
        "https://bhamfiremap.reformedbytes.com/api/health/system-status",
      {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
        headers: {
          "CF-Access-Client-Id": clientId,
          "CF-Access-Client-Secret": clientSecret,
        },
      },
    );
    if (!response.ok) throw new Error(`FireMap returned ${response.status}`);
    return NextResponse.json(await response.json(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "System status is unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

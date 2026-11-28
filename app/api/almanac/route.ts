import { NextResponse } from "next/server";
import { getProvider } from "@/lib/data/provider";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getProvider().almanacWind();
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "no-store, max-age=0"
    }
  });
}

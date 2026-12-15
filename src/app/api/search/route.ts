import { NextResponse, type NextRequest } from "next/server";
import { configFromEnv, searchAll } from "@/lib/search";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!query) {
    return NextResponse.json({ error: "検索語を入れてください" }, { status: 400 });
  }
  if (query.length > 100) {
    return NextResponse.json({ error: "検索語は100文字以内にしてください" }, { status: 400 });
  }
  const result = await searchAll(query, configFromEnv());
  return NextResponse.json(result);
}

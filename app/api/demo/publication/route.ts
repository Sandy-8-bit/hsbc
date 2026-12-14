import { publishedPreview } from "@/lib/published";
export async function GET() {
  try {
    return Response.json(
      { published: await publishedPreview() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "Publication unavailable" }, { status: 503 });
  }
}

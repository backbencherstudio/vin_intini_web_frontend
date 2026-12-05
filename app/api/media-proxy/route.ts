import { NextRequest, NextResponse } from "next/server";

function getAllowedHosts(): Set<string> {
  const hosts = new Set<string>([
    "127.0.0.1",
    "localhost",
    "vini.softvenceomegaforce.cloud",
    "backend.mindunite.com",
    "vin.apphero.agency",
    "vini.pixelstack.cloud",
  ]);

  for (const envUrl of [
    process.env.API_BASE_URL,
    process.env.NEXT_PUBLIC_API_BASE_URL,
  ]) {
    if (!envUrl) continue;
    try {
      const parsed = new URL(envUrl);
      if (parsed.hostname) hosts.add(parsed.hostname.toLowerCase());
    } catch {
      // ignore invalid env URL
    }
  }

  return hosts;
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return NextResponse.json({ error: "Unsupported protocol" }, { status: 400 });
  }

  const allowedHosts = getAllowedHosts();
  if (
    !allowedHosts.has(parsed.hostname.toLowerCase()) ||
    !parsed.pathname.startsWith("/storage/")
  ) {
    return NextResponse.json({ error: "Forbidden media target" }, { status: 403 });
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Failed to fetch image" },
        { status: upstream.status },
      );
    }

    const contentType = upstream.headers.get("content-type") || "";
    if (!contentType.toLowerCase().startsWith("image/")) {
      return NextResponse.json(
        { error: "Target is not an image" },
        { status: 415 },
      );
    }

    const buffer = await upstream.arrayBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to proxy image" },
      { status: 502 },
    );
  }
}

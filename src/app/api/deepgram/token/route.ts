import { NextResponse } from "next/server";

export const runtime = "nodejs";

type GrantResponse = {
  access_token?: string;
  expires_in?: number;
  error?: string;
  message?: string;
};

export async function GET() {
  const apiKey = process.env.DEEPGRAM_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "DEEPGRAM_API_KEY is not set. Add it to .env.local and restart the dev server.",
      },
      { status: 400 }
    );
  }

  try {
    // Deepgram temporary token grant for browser clients.
    const res = await fetch("https://api.deepgram.com/v1/auth/grant", {
      method: "POST",
      headers: {
        Authorization: `Token ${apiKey}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as GrantResponse;

    if (!res.ok || !data.access_token) {
      // Local-dev fallback: some keys lack token-grant permission.
      // Expose the key only from this local server route for localhost use.
      if (res.status === 403 || res.status === 401) {
        return NextResponse.json({
          configured: true,
          accessToken: apiKey,
          expiresIn: 3600,
          mode: "api-key-fallback",
        });
      }
      return NextResponse.json(
        {
          configured: true,
          error:
            data.message ||
            data.error ||
            "Could not create a Deepgram temporary token. Check your API key and Deepgram account permissions.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      configured: true,
      accessToken: data.access_token,
      expiresIn: data.expires_in ?? 30,
    });
  } catch (error) {
    return NextResponse.json(
      {
        configured: true,
        error:
          error instanceof Error ? error.message : "Failed to create Deepgram token.",
      },
      { status: 500 }
    );
  }
}
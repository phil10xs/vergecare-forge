import { NextResponse } from "next/server";

/**
 * CORS for the Forge Custom UI frontend, which calls this API cross-origin
 * from the Atlassian iframe. Auth rides on bearer/grants headers (never
 * cookies), so a wildcard origin is safe. Handles preflights for the Blob
 * handshake, submissions, and reads.
 */
function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-vergecare-grant",
    "Access-Control-Max-Age": "86400",
  };
}

export function middleware(request: Request) {
  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: corsHeaders() });
  }
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(corsHeaders())) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: "/api/:path*",
};

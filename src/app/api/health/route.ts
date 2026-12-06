import { connection } from "next/server";

import { integrationStatus } from "@/lib/env/server";

/**
 * Liveness + configuration check for deploys and uptime monitors.
 * Reports which integrations are configured — never their values.
 */
export async function GET() {
  await connection();
  try {
    return Response.json(
      { status: "ok", integrations: integrationStatus() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    // Invalid configuration: report that it is misconfigured without echoing env values.
    console.error("[health] configuration error", error);
    return Response.json(
      { status: "misconfigured", message: "Server environment is invalid. Check deployment logs." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

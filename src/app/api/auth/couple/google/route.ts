import { coupleSessionRoute } from "@/lib/couple-session-route";

/** POST /api/auth/couple/google — BFF for POST /v1/auth/couple/google (COUP-03). */
export async function POST(request: Request) {
  return coupleSessionRoute(request, "google");
}

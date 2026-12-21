import { coupleSessionRoute } from "@/lib/couple-session-route";

/** POST /api/auth/couple/sign-in — BFF for POST /v1/auth/couple/sign-in. */
export async function POST(request: Request) {
  return coupleSessionRoute(request, "sign-in");
}

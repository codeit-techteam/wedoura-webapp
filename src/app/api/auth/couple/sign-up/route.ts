import { coupleSessionRoute } from "@/lib/couple-session-route";

/** POST /api/auth/couple/sign-up — BFF for POST /v1/auth/couple/sign-up. */
export async function POST(request: Request) {
  return coupleSessionRoute(request, "sign-up");
}

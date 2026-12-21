import type { Metadata } from "next";
import { Suspense } from "react";
import { CoupleLoginClient } from "@/components/auth/CoupleLoginClient";
import { isRemoteApi } from "@/lib/api-config";
import { coupleGoogleClientId } from "@/lib/couple-session-route";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Couple login",
  description: "Sign in to your Wedoura wedding space.",
  path: "/login",
  noIndex: true,
});

export default async function CoupleLoginPage() {
  const googleClientId = await coupleGoogleClientId();
  return (
    <Suspense fallback={null}>
      <CoupleLoginClient remote={isRemoteApi()} googleClientId={googleClientId} />
    </Suspense>
  );
}

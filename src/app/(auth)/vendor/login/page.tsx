import type { Metadata } from "next";
import { Suspense } from "react";
import { VendorLoginClient } from "@/components/auth/VendorLoginClient";
import { isRemoteApi } from "@/lib/api-config";
import { coupleGoogleClientId } from "@/lib/couple-session-route";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Vendor login",
  description: "Sign in to your Wedoura vendor profile.",
  path: "/vendor/login",
  noIndex: true,
});

export default async function VendorLoginPage() {
  // The same Google OAuth client serves couple and vendor sign-in.
  const googleClientId = await coupleGoogleClientId();
  return (
    <Suspense fallback={null}>
      <VendorLoginClient remote={isRemoteApi()} googleClientId={googleClientId} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { VendorLoginClient } from "@/components/auth/VendorLoginClient";
import { isRemoteApi } from "@/lib/api-config";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Vendor login",
  description: "Sign in to your Wedoura vendor profile.",
  path: "/vendor/login",
  noIndex: true,
});

export default function VendorLoginPage() {
  return (
    <Suspense fallback={null}>
      <VendorLoginClient remote={isRemoteApi()} />
    </Suspense>
  );
}

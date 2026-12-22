import type { Metadata } from "next";
import { SoulmatesCreateForm } from "@/components/soulmates/SoulmatesCreateForm";
import { isRemoteApi } from "@/lib/api-config";
import { coupleGoogleClientId } from "@/lib/couple-session-route";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Create your Soulmates profile",
  description:
    "Create a Wedoura Soulmates profile in a few calm steps. Verified by hand, private until you both say yes.",
  path: "/soulmates/create",
  noIndex: true,
});

export default async function SoulmatesCreatePage() {
  const googleClientId = await coupleGoogleClientId();
  return <SoulmatesCreateForm remote={isRemoteApi()} googleClientId={googleClientId} />;
}

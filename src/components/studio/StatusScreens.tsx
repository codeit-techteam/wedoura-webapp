"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  IdentityDocumentFields,
  type IdentityDraft,
} from "@/components/profile/IdentityDocumentFields";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Label } from "@/components/ui/Label";
import type { VendorAccount, VendorIdType } from "@/data/types";
import { idTypeNeedsBack } from "@/lib/identity-document";
import { uploadIdentityFiles } from "@/lib/identity-upload-client";
import { reuploadIdentityRemote } from "@/lib/vendor-auth-client";
import { logout } from "@/lib/vendor-api";

export type StatusDocument = {
  type: string;
  status: string;
  rejectReason?: string;
};

/** What non-approved accounts see instead of the portal. */
export function AccountStatusScreen({
  account,
  document,
  remote = false,
}: {
  account: VendorAccount;
  document?: StatusDocument | null;
  remote?: boolean;
}) {
  const documentRejected = document?.status === "rejected";
  // An invited vendor's account is made by the team, without an identity document.
  const documentMissing = remote && account.status === "applied" && document === null;

  return (
    <main className="flex min-h-dvh flex-col justify-center bg-ivory py-16">
      <Container>
        {documentMissing && (
          <Card label="Identity document" title="Upload your ID to finish your application." role="status">
            <p className="mt-4 text-mute">
              We check every vendor&apos;s identity before approval. Upload a masked Aadhaar or another government
              ID; only our team sees it.
            </p>
            <ReuploadForm />
          </Card>
        )}
        {account.status === "applied" && !documentRejected && !documentMissing && (
          <Card label="Application received" title="Your application is under review." role="status">
            <p className="mt-4 text-mute">
              We look at every application by hand, usually within a few days. Once you are approved, this
              page becomes your studio: you build your profile here and publish it yourself.
            </p>
          </Card>
        )}
        {documentRejected && (
          <Card label="Identity document" title="Please upload your ID again." role="status">
            <p className="mt-4 text-mute">
              {document?.rejectReason || "We could not verify this document. Upload a clearer copy."}
            </p>
            {remote ? <ReuploadForm type={document?.type} /> : null}
          </Card>
        )}
        {account.status === "rejected" && (
          <Card label="Application update" title="We could not approve this application." role="status">
            <p className="mt-4 text-mute">{account.rejectionNote || "Write to us if you think we got this wrong."}</p>
            <div className="mt-8">
              <Button href="/contact" variant="outline">
                Contact us
              </Button>
            </div>
          </Card>
        )}
        {account.status === "suspended" && (
          <Card label="Account" title="This account is suspended." role="status">
            <p className="mt-4 text-mute">
              {account.suspensionNote ||
                "Your listing is not shown to couples right now. Write to us to sort it out."}
            </p>
            <div className="mt-8">
              <Button href="/contact" variant="outline">
                Contact us
              </Button>
            </div>
          </Card>
        )}
      </Container>
    </main>
  );
}

function ReuploadForm({ type }: { type?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<IdentityDraft>({
    type: (type as VendorIdType) || "masked_aadhaar",
    front: null,
    back: null,
    consent: false,
  });
  const [errors, setErrors] = useState<Partial<Record<"type" | "front" | "back" | "consent", string>>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function submit() {
    const next: Partial<Record<"type" | "front" | "back" | "consent", string>> = {};
    if (!draft.front) next.front = "Upload the front of your ID.";
    if (idTypeNeedsBack(draft.type) && !draft.back) next.back = "Upload the back of your ID.";
    if (!draft.consent || !draft.consentAt) {
      next.consent = "Please agree so we can use this document to verify your identity.";
    }
    setErrors(next);
    if (Object.keys(next).length || !draft.front) return;

    setBusy(true);
    setFormError("");
    const uploaded = await uploadIdentityFiles({
      type: draft.type,
      front: draft.front,
      back: draft.back,
      onProgress: (side, percent) => setNote(`Uploading ${side}… ${percent}%`),
    });
    if (!uploaded.ok) {
      setBusy(false);
      setNote("");
      setFormError(uploaded.error);
      return;
    }
    const result = await reuploadIdentityRemote({
      type: draft.type,
      frontUploadToken: uploaded.frontUploadToken,
      backUploadToken: uploaded.backUploadToken,
      consentAt: draft.consentAt,
    });
    setBusy(false);
    setNote("");
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    router.refresh();
    window.location.reload();
  }

  return (
    <div className="mt-8 grid gap-6">
      <IdentityDocumentFields value={draft} onChange={setDraft} errors={errors} lockType={Boolean(type)} />
      {formError ? (
        <p className="text-small text-ink" role="alert">
          {formError}
        </p>
      ) : null}
      {note ? (
        <p className="text-small text-mute" role="status">
          {note}
        </p>
      ) : null}
      <button
        type="button"
        className="inline-flex min-h-12 items-center justify-center bg-ink px-8 font-sans text-button font-medium tracking-button text-ivory uppercase hover:bg-gold-deep"
        disabled={busy}
        onClick={() => void submit()}
      >
        {busy ? note || "Uploading…" : "Submit for review"}
      </button>
    </div>
  );
}

function Card({
  label,
  title,
  role,
  children,
}: {
  label: string;
  title: string;
  role?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="mx-auto w-full max-w-xl border border-line bg-white p-8 md:p-12" role={role}>
      <Label>{label}</Label>
      <p className="mt-3 font-serif text-h2">{title}</p>
      {children}
      <p className="mt-8 border-t border-line pt-5">
        <button
          type="button"
          onClick={() => {
            void logout().then(() => router.push("/"));
          }}
          className="link-draw tap text-small text-mute hover:text-ink"
        >
          Sign out
        </button>
      </p>
    </div>
  );
}

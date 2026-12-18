import type { VendorIdType } from "@/data/types";
import { idTypeNeedsBack } from "@/lib/identity-document";

export type UploadLink = {
  uploadToken: string;
  uploadUrl: string;
  expiresAt: string;
  headers: Record<string, string>;
  side: string;
};

type ApiFail = { ok: false; error: string; fields?: Record<string, string>; code?: string };

async function readJson(res: Response): Promise<{
  ok?: boolean;
  value?: unknown;
  error?: { code?: string; message?: string; fields?: Record<string, string> } | string;
}> {
  try {
    return (await res.json()) as {
      ok?: boolean;
      value?: unknown;
      error?: { code?: string; message?: string; fields?: Record<string, string> } | string;
    };
  } catch {
    return {};
  }
}

function failFrom(data: Awaited<ReturnType<typeof readJson>>, fallback: string): ApiFail {
  if (data.error && typeof data.error === "object") {
    return {
      ok: false,
      error: data.error.message ?? fallback,
      fields: data.error.fields,
      code: data.error.code,
    };
  }
  if (typeof data.error === "string") return { ok: false, error: data.error };
  return { ok: false, error: fallback };
}

function putWithProgress(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value);
    }
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || !onProgress) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error("The file could not be uploaded. Try again."));
    };
    xhr.onerror = () => reject(new Error("The file could not be uploaded. Try again."));
    xhr.send(file);
  });
}

function contentTypeOf(file: File): string {
  if (file.type === "image/jpeg" || file.type === "image/png" || file.type === "application/pdf") {
    return file.type;
  }
  if (/\.png$/i.test(file.name)) return "image/png";
  if (/\.pdf$/i.test(file.name)) return "application/pdf";
  return "image/jpeg";
}

/** Ask the BFF for signed links, then PUT each file to the private bucket. */
export async function uploadIdentityFiles(input: {
  type: VendorIdType;
  front: File;
  back?: File | null;
  onProgress?: (label: string, percent: number) => void;
}): Promise<{ ok: true; frontUploadToken: string; backUploadToken?: string } | ApiFail> {
  const files = [
    { contentType: contentTypeOf(input.front), size: input.front.size, side: "front" },
  ];
  if (idTypeNeedsBack(input.type) && input.back) {
    files.push({
      contentType: contentTypeOf(input.back),
      size: input.back.size,
      side: "back",
    });
  }

  const signed = await fetch("/api/uploads/identity", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ files }),
  });
  const signedBody = await readJson(signed);
  if (!signedBody.ok) {
    return failFrom(signedBody, "Could not start the identity upload.");
  }
  const uploads = (signedBody.value as { uploads?: UploadLink[] } | undefined)?.uploads ?? [];
  const frontLink = uploads.find((row) => row.side === "front") ?? uploads[0];
  const backLink = uploads.find((row) => row.side === "back");
  if (!frontLink) return { ok: false, error: "Could not start the identity upload." };

  try {
    input.onProgress?.("front", 0);
    await putWithProgress(frontLink.uploadUrl, input.front, frontLink.headers, (percent) =>
      input.onProgress?.("front", percent),
    );
    if (backLink && input.back) {
      input.onProgress?.("back", 0);
      await putWithProgress(backLink.uploadUrl, input.back, backLink.headers, (percent) =>
        input.onProgress?.("back", percent),
      );
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "The file could not be uploaded." };
  }

  return {
    ok: true,
    frontUploadToken: frontLink.uploadToken,
    backUploadToken: backLink?.uploadToken,
  };
}

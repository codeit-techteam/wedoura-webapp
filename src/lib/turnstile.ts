/**
 * Cloudflare Turnstile for the public forms. Off unless NEXT_PUBLIC_TURNSTILE_SITE_KEY is set
 * (the server checks the token only when TURNSTILE_SECRET is set; set both or neither).
 * The widget is invisible and only shows a small box when Cloudflare needs a click.
 */

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const TIMEOUT_MS = 30_000;

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadScript(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    script.onerror = () => reject(new Error("turnstile"));
    document.head.appendChild(script);
  }).catch((err: unknown) => {
    scriptPromise = null;
    throw err;
  });
  return scriptPromise;
}

/** A fresh token for one submission, or undefined when Turnstile is off or failed (the server then answers). */
export async function turnstileToken(): Promise<string | undefined> {
  if (!SITE_KEY || typeof window === "undefined") return undefined;
  let api: TurnstileApi;
  try {
    api = await loadScript();
  } catch {
    return undefined;
  }

  return new Promise<string | undefined>((resolve) => {
    const host = document.createElement("div");
    host.className = "fixed bottom-4 right-4 z-50";
    document.body.appendChild(host);
    let widgetId = "";
    let done = false;
    const finish = (token?: string) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      if (widgetId) api.remove(widgetId);
      host.remove();
      resolve(token);
    };
    const timer = window.setTimeout(() => finish(undefined), TIMEOUT_MS);
    try {
      widgetId = api.render(host, {
        sitekey: SITE_KEY,
        appearance: "interaction-only",
        callback: (token: string) => finish(token),
        "error-callback": () => finish(undefined),
        "timeout-callback": () => finish(undefined),
      });
    } catch {
      finish(undefined);
    }
  });
}

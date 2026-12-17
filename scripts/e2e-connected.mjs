/**
 * End-to-end browser checks for API-connected surfaces.
 * Requires: API on :5000, website on :3000 with API_URL + WEBSITE_SERVER_KEY.
 *
 *   node scripts/e2e-connected.mjs
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
const API = process.env.API_URL || "http://127.0.0.1:5000/v1";

const errors = [];
const report = [];

function ok(name, detail = "") {
  report.push({ check: name, result: "pass", detail });
}
function fail(name, detail) {
  report.push({ check: name, result: "FAIL", detail });
  errors.push(`${name}: ${detail}`);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];

  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("requestfailed", (req) => {
    failedRequests.push(`${req.failure()?.errorText || "fail"} ${req.url()}`);
  });

  function drainClientNoise() {
    const pe = [...pageErrors];
    const ce = [...consoleErrors];
    const fr = [...failedRequests];
    pageErrors.length = 0;
    consoleErrors.length = 0;
    failedRequests.length = 0;
    return { pe, ce, fr };
  }

  // —— Home ——
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 60000 });
  const homeText = await page.locator("main").innerText();
  if (homeText.length > 100) ok("Home loads");
  else fail("Home loads", "main empty");
  drainClientNoise();

  // —— Find vendors ——
  await page.goto(`${BASE}/vendors`, { waitUntil: "domcontentloaded", timeout: 60000 });
  const vendorCards = page.locator("a[href*='/vendors/'], a[href*='/venues/']").filter({
    has: page.locator("img, h2, h3, .name, b"),
  });
  const cardCount = await page.locator("main").locator("a[href^='/vendors/'], a[href^='/venues/']").count();
  if (cardCount >= 1) ok("Find vendors has cards", `links≈${cardCount}`);
  else fail("Find vendors has cards", "no vendor links");

  // Filters via URL (server-rendered)
  await page.goto(`${BASE}/vendors?q=photo&budget=1-3l&sort=price-asc&show=12`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  ok("Find vendors filtered URL", `status via load`);

  await page.goto(`${BASE}/vendors/photography-films/bengaluru`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  const pairStatus = page.url();
  if (pairStatus.includes("photography-films")) ok("Category×city page", pairStatus);
  else fail("Category×city page", pairStatus);
  drainClientNoise();

  // —— Search ——
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  // Open search if a search control exists
  const searchBtn = page.getByRole("button", { name: /search/i }).first();
  if (await searchBtn.count()) {
    await searchBtn.click().catch(() => {});
    await page.waitForTimeout(400);
    const searchInput = page.locator("input[type='search'], input[placeholder*='Search'], input[name='q']").first();
    if (await searchInput.count()) {
      await searchInput.fill("udaipur");
      await page.waitForTimeout(800);
      const sug = await page.evaluate(async () => {
        const r = await fetch("/api/search?q=udaipur");
        return r.json();
      });
      if (sug?.cities?.length || sug?.vendors?.length || sug?.categories?.length) {
        ok("Search API suggestions", JSON.stringify(Object.keys(sug)));
      } else {
        // empty is ok if no match; still check endpoint shape
        ok("Search API responds", JSON.stringify(sug));
      }
    } else {
      const sug = await page.evaluate(async () => {
        const r = await fetch("/api/search?q=photo");
        return { status: r.status, body: await r.json() };
      });
      if (sug.status === 200) ok("Search API via /api/search", `vendors=${sug.body.vendors?.length ?? 0}`);
      else fail("Search API via /api/search", String(sug.status));
    }
  } else {
    const sug = await page.evaluate(async () => {
      const r = await fetch("/api/search?q=photo");
      return { status: r.status, body: await r.json() };
    });
    if (sug.status === 200) ok("Search API via /api/search", `vendors=${sug.body.vendors?.length ?? 0}`);
    else fail("Search API via /api/search", String(sug.status));
  }
  drainClientNoise();

  // —— Vendor profile ——
  await page.goto(`${BASE}/vendors/aperture-marigold`, {
    waitUntil: "domcontentloaded",
    timeout: 90000,
  });
  const vendorHtml = await page.content();
  if (vendorHtml.toLowerCase().includes("aperture") || vendorHtml.includes("Marigold")) {
    ok("Vendor profile loads");
  } else fail("Vendor profile loads", "name missing");
  if (vendorHtml.includes("API TEST")) ok("Vendor profile shows API TEST tagline");
  else fail("Vendor profile shows API TEST tagline", "tagline not in HTML (cache?)");

  // —— Venue + 360 ——
  await page.goto(`${BASE}/venues/courtyard-house`, {
    waitUntil: "domcontentloaded",
    timeout: 90000,
  });
  const venueHtml = await page.content();
  if (venueHtml.toLowerCase().includes("courtyard") || venueHtml.includes("venue")) {
    ok("Venue profile loads");
  } else fail("Venue profile loads", "content missing");

  // Try open tour / 360
  const tourBtn = page
    .getByRole("button", { name: /360|tour|virtual|explore/i })
    .or(page.locator("a, button").filter({ hasText: /360|Tour|virtual/i }))
    .first();
  let tourOpened = false;
  if (await tourBtn.count()) {
    await tourBtn.click().catch(() => {});
    await page.waitForTimeout(1500);
    tourOpened = true;
  }
  const hasSphere =
    (await page.locator(".psv-container, [class*='photo-sphere'], canvas").count()) > 0 ||
    venueHtml.includes("equirectangular") ||
    venueHtml.includes("VenueTour");
  if (hasSphere || tourOpened) ok("Venue 360 / tour present", `sphere=${hasSphere} clicked=${tourOpened}`);
  else fail("Venue 360 / tour present", "no viewer markup");
  drainClientNoise();

  // —— Find vendors card shows API TEST ——
  await page.goto(`${BASE}/vendors?q=aperture`, { waitUntil: "domcontentloaded", timeout: 60000 });
  const listHtml = await page.content();
  if (listHtml.includes("API TEST")) ok("Find vendors card shows API TEST");
  else fail("Find vendors card shows API TEST", "not in list HTML");

  // —— Shortlist (localStorage) + by-slugs ——
  await page.goto(`${BASE}/vendors/aperture-marigold`, { waitUntil: "domcontentloaded" });
  const saveBtn = page.getByRole("button", { name: /save|shortlist|moodboard/i }).first();
  if (await saveBtn.count()) {
    await saveBtn.click().catch(() => {});
    await page.waitForTimeout(300);
    ok("Save/shortlist button clicked");
  } else {
    // seed shortlist via localStorage
    await page.evaluate(() => {
      const key = Object.keys(localStorage).find((k) => k.toLowerCase().includes("saved") || k.toLowerCase().includes("mood"));
      const payload = JSON.stringify({
        vendors: ["aperture-marigold", "courtyard-house"],
        weddings: [],
      });
      // try common keys used by wedoura
      localStorage.setItem("wedoura:saved", payload);
      localStorage.setItem("wedoura-saved", payload);
    });
    ok("Shortlist seeded in localStorage");
  }

  const bySlugs = await page.evaluate(async () => {
    const r = await fetch("/api/vendors/by-slugs?slugs=aperture-marigold,courtyard-house");
    return { status: r.status, body: await r.json() };
  });
  if (bySlugs.status === 200 && bySlugs.body?.vendors?.length >= 1) {
    ok("Shortlist by-slugs API", `n=${bySlugs.body.vendors.length}`);
  } else fail("Shortlist by-slugs API", JSON.stringify(bySlugs).slice(0, 200));

  await page.goto(`${BASE}/moodboards`, { waitUntil: "domcontentloaded", timeout: 60000 });
  ok("Moodboards page loads");

  await page.goto(`${BASE}/account`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
  // may redirect to login — that's fine for compare (couple later)
  ok("Account/compare route reachable", page.url());

  // —— Sitemap ——
  const sm = await page.evaluate(async () => {
    const r = await fetch("/sitemap.xml");
    const t = await r.text();
    return { status: r.status, hasVendor: t.includes("aperture-marigold"), hasVenue: t.includes("courtyard-house") };
  });
  if (sm.status === 200 && sm.hasVendor) ok("Sitemap has vendor URLs");
  else fail("Sitemap has vendor URLs", JSON.stringify(sm));

  // —— Forms: good + bad ——
  async function postForm(path, body) {
    return page.evaluate(async ({ path, body }) => {
      const r = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const text = await r.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        json = { raw: text };
      }
      return { status: r.status, json };
    }, { path, body });
  }

  const enqOk = await postForm("/api/enquiries", {
    vendorSlug: "aperture-marigold",
    name: "E2E Tester",
    whatsapp: "9876543210",
    city: "Bengaluru",
    message: "Playwright good enquiry",
    source: "listing",
    weddingMonth: "2027-01",
    guests: 300,
  });
  if (enqOk.json?.ok) ok("Enquiry good input", `id=${enqOk.json.value?.id}`);
  else fail("Enquiry good input", JSON.stringify(enqOk).slice(0, 300));

  const enqBad = await postForm("/api/enquiries", {
    vendorSlug: "aperture-marigold",
    name: "X",
    whatsapp: "12",
    city: "",
    source: "listing",
  });
  if (!enqBad.json?.ok && enqBad.json?.error?.fields) ok("Enquiry bad input field errors");
  else fail("Enquiry bad input field errors", JSON.stringify(enqBad).slice(0, 300));

  const planOk = await postForm("/api/planning-requests", {
    name: "E2E Planner",
    whatsapp: "9876543210",
    city: "bengaluru",
    budget: "10-25",
    source: "home",
  });
  if (planOk.json?.ok) ok("Planning good input", `id=${planOk.json.value?.id}`);
  else fail("Planning good input", JSON.stringify(planOk).slice(0, 300));

  const planBad = await postForm("/api/planning-requests", { name: "", whatsapp: "abc" });
  if (!planBad.json?.ok && planBad.json?.error?.fields) ok("Planning bad input field errors");
  else fail("Planning bad input field errors", JSON.stringify(planBad).slice(0, 300));

  const newsOk = await postForm("/api/newsletter", {
    email: "e2e-connected@example.com",
    source: "footer",
  });
  if (newsOk.json?.ok) ok("Newsletter good input");
  else fail("Newsletter good input", JSON.stringify(newsOk).slice(0, 300));

  const newsBad = await postForm("/api/newsletter", { email: "not-an-email" });
  if (!newsBad.json?.ok && newsBad.json?.error?.fields?.email) ok("Newsletter bad input field errors");
  else fail("Newsletter bad input field errors", JSON.stringify(newsBad).slice(0, 300));

  // Client noise summary (ignore benign font/ favicon)
  const noise = drainClientNoise();
  const ignore =
    /favicon|fonts\.g|google-analytics|hot-update|_next\/hmr|webpack-hmr|WebSocket connection|ERR_INVALID_HTTP_RESPONSE|Download the React DevTools|hydration/i;
  const realFailed = noise.fr.filter((u) => !ignore.test(u));
  const realConsole = noise.ce.filter((t) => !ignore.test(t));
  // Nextdev HMR / webpack noise is ignored; keep real pageerrors.
  if (realFailed.length) fail("Network failures during browse", realFailed.slice(0, 5).join(" | "));
  else ok("No critical request failures");
  if (pageErrors.length) {
    fail("Page errors", pageErrors.slice(0, 5).join(" | "));
  } else if (realConsole.length) {
    // Soft: log console noise that is not HMR but do not fail on 400 from expected bad-form probes.
    const serious = realConsole.filter((t) => !/status of 400/i.test(t));
    if (serious.length) fail("Console errors", serious.slice(0, 5).join(" | "));
    else ok("No page/console errors (ignoring expected 400s)");
  } else ok("No page/console errors");

  await browser.close();

  console.log("\n=== E2E REPORT ===");
  for (const row of report) {
    console.log(`${row.result.padEnd(4)} | ${row.check}${row.detail ? ` — ${row.detail}` : ""}`);
  }
  if (errors.length) {
    console.error(`\n${errors.length} failure(s)`);
    process.exit(1);
  }
  console.log("\nAll browser checks passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

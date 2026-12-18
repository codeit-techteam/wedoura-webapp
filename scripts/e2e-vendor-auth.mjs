/**
 * Playwright checks for vendor sign-in and application against the local API.
 *
 * Needs:
 *   - API on :5000 (restart after /v1/me document fields)
 *   - website on :3000 with API_URL=http://127.0.0.1:5000/v1
 *   - private-bucket CORS applied (see server docs/build/PRIVATE-BUCKET-CORS.md)
 *
 *   node scripts/e2e-vendor-auth.mjs
 *
 * Creates sample vendors with emails web.flow.*@example.com (sample: true).
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
const SERVER_ROOT = process.env.WEDOURA_SERVER || "D:/codeit/wedoura/server";

const errors = [];
const report = [];

function ok(name, detail = "") {
  report.push({ check: name, result: "pass", detail });
}
function fail(name, detail) {
  report.push({ check: name, result: "FAIL", detail });
  errors.push(`${name}: ${detail}`);
}

function jpegBytes() {
  return Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00,
    0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
  ]);
}

function pdfBytes() {
  return Buffer.from("%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
}

function writeSampleFiles() {
  const dir = mkdtempSync(join(tmpdir(), "wedoura-id-"));
  const jpg = join(dir, "id-front.jpg");
  const pdf = join(dir, "id-back.pdf");
  writeFileSync(jpg, jpegBytes());
  writeFileSync(pdf, pdfBytes());
  return { jpg, pdf };
}

function runAdmin(action, email, note) {
  const args = [
    "run",
    "web:e2e-vendor-ops",
    "--",
    "--yes",
    `--action=${action}`,
    `--email=${email}`,
  ];
  if (note) args.push(`--note=${note}`);
  execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", args, {
    cwd: SERVER_ROOT,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
}

async function chooseFirstOption(page, selectId) {
  await page.locator(`#${selectId}`).click();
  const options = page.getByRole("option");
  const count = await options.count();
  for (let i = 0; i < count; i += 1) {
    const text = (await options.nth(i).innerText()).trim();
    if (text && text !== "Choose one") {
      await options.nth(i).click();
      return text;
    }
  }
  throw new Error(`No option in #${selectId}`);
}

async function fillApplication(page, { email, password, jpg, pdf }) {
  await page.goto(`${BASE}/list-your-business`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.getByRole("button", { name: "Start my application" }).click();
  await page.locator("#su-business").fill("Flow Studio");
  await chooseFirstOption(page, "su-category");
  await chooseFirstOption(page, "su-city");
  await page.locator("#su-worklink").fill("https://instagram.com/wedoura.flow");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator("#su-contact").fill("Flow Vendor");
  await page.locator("#su-whatsapp").fill("9876543210");
  await page.locator("#su-email").fill(email);
  await page.locator("#su-password").fill(password);
  await page.getByRole("button", { name: "Continue" }).click();

  const typeSelect = page.locator("button[aria-haspopup='listbox']").first();
  await typeSelect.click();
  await page.getByRole("option", { name: "Masked Aadhaar" }).click();

  const fileInputs = page.locator("input[type='file']");
  await fileInputs.nth(0).setInputFiles(jpg);
  await fileInputs.nth(1).setInputFiles(pdf);
  await page.getByRole("checkbox", { name: /verify my identity/i }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator("#su-consent").check();
  await page.getByRole("button", { name: "Submit application" }).click();
}

async function vendorLogin(page, email, password) {
  await page.goto(`${BASE}/vendor/login`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.locator("input[type='email']").fill(email);
  await page.locator("input[autocomplete='current-password']").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

async function main() {
  const files = writeSampleFiles();
  const stamp = Date.now();
  const email = `web.flow.${stamp}@example.com`;
  const password = `Flow${stamp}Aa`;
  const rejectNote = "The photo is blurry. Please upload a clearer copy.";

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  await page.goto(`${BASE}/vendor-studio`, { waitUntil: "domcontentloaded", timeout: 60000 });
  if (page.url().includes("/vendor/login") && page.url().includes("next=")) {
    ok("Signed-out visitor sent to sign-in", page.url());
  } else {
    fail("Signed-out visitor sent to sign-in", page.url());
  }

  try {
    await fillApplication(page, { email, password, jpg: files.jpg, pdf: files.pdf });
    await page.getByText("Your reference number is").waitFor({ timeout: 90000 });
    const refText = await page.locator("main, section").innerText();
    const ref = refText.match(/WV-\d+/);
    if (ref) ok("Application success shows server reference", ref[0]);
    else fail("Application success shows server reference", refText.slice(0, 200));
  } catch (err) {
    fail("Apply with JPG and PDF", err instanceof Error ? err.message : String(err));
  }

  await page.getByRole("link", { name: "See application status" }).click();
  try {
    await page.getByText("Your application is under review.").waitFor({ timeout: 30000 });
    ok("Applied screen after application");
  } catch {
    fail("Applied screen after application", await page.locator("body").innerText());
  }

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(/\/($|\?)/, { timeout: 15000 }).catch(() => {});
  await page.goto(`${BASE}/vendor-studio`, { waitUntil: "domcontentloaded" });
  if (page.url().includes("/vendor/login")) ok("Sign out clears the studio session");
  else fail("Sign out clears the studio session", page.url());

  await vendorLogin(page, email, password);
  try {
    await page.getByText("Your application is under review.").waitFor({ timeout: 30000 });
    ok("Sign in again reaches applied screen");
  } catch {
    fail("Sign in again reaches applied screen", page.url());
  }

  await page.getByRole("button", { name: "Sign out" }).click();
  await vendorLogin(page, email, "wrong-password-xx");
  try {
    await page.getByText("Wrong password.").waitFor({ timeout: 15000 });
    ok("Wrong password error");
  } catch {
    fail("Wrong password error", await page.locator("body").innerText());
  }

  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.locator("input[type='email']").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  try {
    await page.getByText("Check your").waitFor({ timeout: 15000 });
    ok("Forgot password succeeds");
  } catch {
    fail("Forgot password succeeds", await page.locator("body").innerText());
  }

  try {
    runAdmin("reject-document", email, rejectNote);
    await vendorLogin(page, email, password);
    await page.getByText("Please upload your ID again.").waitFor({ timeout: 30000 });
    await page.getByText(rejectNote).waitFor({ timeout: 10000 });
    ok("Rejected document screen with reason");
    const reuploadInputs = page.locator("input[type='file']");
    await reuploadInputs.nth(0).setInputFiles(files.jpg);
    if ((await reuploadInputs.count()) > 1) {
      await reuploadInputs.nth(1).setInputFiles(files.pdf);
    }
    await page.getByRole("checkbox", { name: /verify my identity/i }).check();
    await page.getByRole("button", { name: "Submit for review" }).click();
    await page.getByText("Your application is under review.").waitFor({ timeout: 90000 });
    ok("Re-upload returns to applied screen");
  } catch (err) {
    fail("Rejected vendor re-upload", err instanceof Error ? err.message : String(err));
  }

  try {
    runAdmin("approve", email);
    await page.getByRole("button", { name: "Sign out" }).click().catch(() => {});
    await vendorLogin(page, email, password);
    await page.getByRole("heading", { name: /Welcome back/ }).waitFor({ timeout: 30000 });
    ok("Approved vendor reaches the dashboard");
  } catch (err) {
    fail("Approved vendor reaches the dashboard", err instanceof Error ? err.message : String(err));
  }

  await browser.close();

  console.log(JSON.stringify(report, null, 2));
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

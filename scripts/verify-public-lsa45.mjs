import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
// Manual end-to-end oracle for the isolated local LSA45 preview, not a production runner.
// Requires www:4153, API:4150 and Mailpit:48146 with the synthetic .test recipient.
await fetch("http://127.0.0.1:48146/api/v1/messages", { signal: AbortSignal.timeout(5000) }).then(
  (r) => {
    if (!r.ok) throw new Error("Local Mailpit required");
  },
);
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1100 },
  reducedMotion: "reduce",
  hasTouch: true,
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto("http://127.0.0.1:4153/contact");
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: ".preview/contact-desktop.png", fullPage: true });
  if (await page.locator("iframe").count()) throw new Error("Map loaded before consent");
  await page.getByRole("button", { name: "Afficher la carte" }).click();
  await page.locator('iframe[title="CoverView à Cointrin"]').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".preview/contact-mobile.png", fullPage: true });
  await page.getByRole("link", { name: "Compléter le LSA 45" }).click();
  await page.getByRole("button", { name: "Commencer", exact: true }).click();
  await page.getByLabel("Quels sont vos nom et prénom ?").fill("De la Fontaine Élodie Marie");
  await page.screenshot({ path: ".preview/lsa-question-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByLabel("Quelle est votre adresse email ?").fill("signature-test@coverview.test");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.getByRole("heading", { name: "Lisez, puis signez." }).waitFor();
  await page.screenshot({ path: ".preview/lsa-document-mobile.png", fullPage: true });
  const pad = page.getByRole("application", { name: "Zone de signature" });
  const box = await pad.boundingBox();
  await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.7);
  await page.mouse.down();
  for (const [x, y] of [
    [0.25, 0.2],
    [0.35, 0.8],
    [0.45, 0.35],
    [0.62, 0.7],
    [0.8, 0.3],
  ])
    await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 8 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Effacer", exact: true }).click();
  if (await pad.locator("polyline").count()) throw new Error("Clear did not clear drawing");
  // Second signature is deliberately drawn, only this one must be submitted.
  const touch = await context.newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width * 0.15, y: box.y + box.height * 0.7 }],
  });
  for (const [x, y] of [
    [0.25, 0.2],
    [0.35, 0.8],
    [0.45, 0.35],
    [0.62, 0.7],
    [0.8, 0.3],
  ])
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: box.x + box.width * x, y: box.y + box.height * y }],
    });
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.getByRole("checkbox").check();
  await page.screenshot({ path: ".preview/lsa-signature-mobile.png", fullPage: true });
  const sent = page.waitForResponse(
    (r) => r.url() === "http://127.0.0.1:4150/public/lsa45" && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Envoyer", exact: true }).click();
  const response = await sent;
  const result = await response.json();
  console.log(JSON.stringify({ submitStatus: response.status(), result }));
  await page.getByRole("heading", { name: "C’est terminé." }).waitFor({ timeout: 60000 });
  await page.screenshot({ path: ".preview/lsa-success-mobile.png", fullPage: true });
  await page.reload();
  await page.getByRole("heading", { name: "C’est terminé." }).waitFor();
  let mail;
  for (let attempt = 0; attempt < 20 && !mail; attempt++) {
    const inbox = await fetch("http://127.0.0.1:48146/api/v1/messages", {
      signal: AbortSignal.timeout(5000),
    }).then((r) => r.json());
    for (const item of inbox.messages) {
      const candidate = await fetch(`http://127.0.0.1:48146/api/v1/message/${item.ID}`, {
        signal: AbortSignal.timeout(5000),
      }).then((r) => r.json());
      if (candidate.Text.includes(result.id)) {
        mail = candidate;
        break;
      }
    }
    if (!mail) await page.waitForTimeout(1000);
  }
  if (
    !mail ||
    !mail.Text.includes("Nom et prénom : De la Fontaine Élodie Marie") ||
    mail.To[0]?.Address !== "reception-lsa45@coverview.test" ||
    mail.Attachments.length !== 1
  )
    throw new Error("Expected local receipt email and PDF missing");
  const pdf = await fetch(
    `http://127.0.0.1:48146/api/v1/message/${mail.ID}/part/${mail.Attachments[0].PartID}`,
    { signal: AbortSignal.timeout(5000) },
  ).then((r) => r.arrayBuffer());
  await writeFile(".preview/lsa45-email.pdf", Buffer.from(pdf));
  if (errors.length) throw new Error(`Browser errors: ${errors.join("; ")}`);
  console.log(JSON.stringify({ errors, completed: true }));
  await writeFile(
    ".preview/qa-result.json",
    JSON.stringify({ result, errors, completed: true }, null, 2),
  );
} finally {
  await browser.close();
}

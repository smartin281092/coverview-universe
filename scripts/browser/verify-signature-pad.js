/* global window, document, TouchEvent, getComputedStyle */
// Playwright CLI run-code function; see roadmap/plans/signature-touch-2026-12-01.plan.md.
// eslint-disable-next-line no-unused-vars -- Playwright CLI evaluates this function as its entry point.
async function verifySignaturePad(page) {
  const pad = page.getByRole("application", { name: "Zone de signature" });
  const clear = page.getByRole("button", { name: "Effacer", exact: true });
  const check = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const engine = page.context().browser().browserType().name();
  const cdp = engine === "chromium" ? await page.context().newCDPSession(page) : null;
  const box = await pad.boundingBox();
  const clearBox = await clear.boundingBox();
  check(clearBox.y >= box.y + box.height, "Erase overlaps drawing");
  check(clearBox.height >= 44, "Erase target smaller than 44px");
  check(
    await pad.evaluate((el) => getComputedStyle(el).touchAction === "none"),
    "Scrolling enabled inside pad",
  );
  const geometry = await pad.locator("svg").boundingBox();
  check(Math.abs(geometry.width / geometry.height - 3) < 0.02, "PDF signature proportions changed");
  const startScroll = await page.evaluate(() => window.scrollY);
  const touch = async (type, points, changed = points) => {
    if (cdp) {
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((p) => ({
          id: p.id,
          x: p.x,
          y: p.y,
          radiusX: 3,
          radiusY: 3,
          force: 1,
        })),
      });
    } else {
      // WebKit's public automation API only provides tap. These DOM TouchEvents
      // exercise our native handlers, not physical iOS gesture arbitration.
      await pad.evaluate(
        (el, { type, points, changed }) => {
          const convert = (p) =>
            document.createTouch(
              window,
              el,
              p.id,
              p.x + window.scrollX,
              p.y + window.scrollY,
              p.x,
              p.y,
            );
          const list = document.createTouchList(...points.map(convert));
          const event = new TouchEvent(type.toLowerCase(), {
            bubbles: true,
            cancelable: true,
            touches: list,
            targetTouches: list,
            changedTouches: document.createTouchList(...changed.map(convert)),
          });
          el.dispatchEvent(event);
          if (!event.defaultPrevented)
            throw new Error("Touch listener did not prevent native scroll");
        },
        { type, points, changed },
      );
    }
  };
  const point = (id, x, y) => ({
    id,
    x: Math.round(box.x + box.width * x),
    y: Math.round(box.y + box.height * y),
  });
  const draw = async (id, outside = false) => {
    const first = point(id, 0.1, 0.65);
    await touch("touchStart", [first]);
    for (let i = 1; i <= 20; i++)
      await touch("touchMove", [point(id, 0.1 + i * 0.035, 0.5 + Math.sin(i * 0.65) * 0.23)]);
    if (outside) await touch("touchMove", [point(id, 1.07, 0.1)]);
    await touch("touchEnd", [], [point(id, 0.8, 0.6)]);
  };
  if (await clear.isEnabled()) await clear.click();
  await pad.evaluate((el) => {
    window.signatureTouchEvidence = { trusted: 0, moves: 0, cancels: 0 };
    el.addEventListener("touchmove", (e) => {
      window.signatureTouchEvidence.moves++;
      if (e.isTrusted) window.signatureTouchEvidence.trusted++;
    });
    el.addEventListener("touchcancel", () => window.signatureTouchEvidence.cancels++);
  });
  for (let i = 0; i < 12; i++) await draw(i + 1, i === 5);
  check((await pad.locator("polyline").count()) === 12, "Repeated strokes lost or duplicated");
  check((await page.evaluate(() => window.scrollY)) === startScroll, "Page scrolled while signing");
  await clear.click();
  check((await pad.locator("polyline").count()) === 0, "Clear left residual ink");
  check(await clear.isDisabled(), "Clear did not reset the value");
  await draw(31);
  // Secondary touch ending must not interrupt the primary stroke.
  const a = point(41, 0.15, 0.5),
    b = point(42, 0.7, 0.6),
    moved = point(41, 0.35, 0.3);
  await touch("touchStart", [a]);
  await touch("touchStart", [a, b], [b]);
  await touch("touchMove", [moved, b], [moved]);
  await touch("touchEnd", [moved], [b]);
  await touch("touchMove", [point(41, 0.6, 0.7)]);
  await touch("touchEnd", [], [point(41, 0.6, 0.7)]);
  check((await pad.locator("polyline").count()) === 2, "Second finger replaced the primary stroke");
  await touch("touchStart", [point(51, 0.1, 0.5)]);
  await touch("touchMove", [point(51, 0.3, 0.4)]);
  await touch("touchCancel", [], [point(51, 0.3, 0.4)]);
  await draw(52);
  check((await pad.locator("polyline").count()) === 4, "Touch cancellation blocked next stroke");
  await clear.click();
  // Real browser capture loss: release while pressed, end outside, draw again.
  await pad.evaluate((el) => {
    el.addEventListener("pointerdown", (e) => {
      window.signaturePointer = e.pointerId;
    });
  });
  await page.mouse.move(box.x + 25, box.y + 50);
  await page.mouse.down();
  await page.mouse.move(box.x + 90, box.y + 35, { steps: 8 });
  await pad.evaluate((el) => el.releasePointerCapture(window.signaturePointer));
  await page.mouse.move(box.x + box.width + 20, box.y - 10);
  await page.mouse.up();
  await page.mouse.move(box.x + 30, box.y + 70);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 40, { steps: 12 });
  await page.mouse.up();
  check((await pad.locator("polyline").count()) === 2, "Lost capture blocked next stroke");
  await clear.click();
  await pad.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  check((await pad.locator("polyline").count()) === 1, "Keyboard signature unavailable");
  await clear.click();
  await draw(71);
  const points = await pad.locator("polyline").evaluateAll((lines) =>
    lines.map((line) =>
      line
        .getAttribute("points")
        .split(" ")
        .map((point) => point.split(",").map(Number)),
    ),
  );
  check(
    points.flat().every(([x, y]) => x >= 0 && x <= 600 && y >= 0 && y <= 200),
    "Coordinates outside PDF bounds",
  );
  await page.screenshot({ path: `output/playwright/signature-${engine}.png` });
  const evidence = await page.evaluate(() => window.signatureTouchEvidence);
  if (cdp) await cdp.detach();
  return {
    engine,
    input: cdp ? "browser touch input (CDP)" : "DOM TouchEvents; real mouse capture and keyboard",
    checks: 12,
    evidence,
    geometry,
    clearHeight: clearBox.height,
    points: points[0].length,
  };
}

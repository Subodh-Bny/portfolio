import { expect, test, type Page } from "@playwright/test";

/* The game exposes its store on `window.__game` when the URL has `?debug`. */
type Snapshot = { phase: string; zone: string | null; panel: string | null; mode: string; night: boolean; collected: number[] };
const snapshot = (page: Page) =>
  page.evaluate(() => {
    const s = window.__game!.game.get();
    return { phase: s.phase, zone: s.zone, panel: s.panel, mode: s.mode, night: s.night, collected: s.collected } as Snapshot;
  });

const SPOTS = [
  { id: "about", label: /about · the stupa/i },
  { id: "project-0", label: /spend mentor/i },
  { id: "project-1", label: /brushstroke/i },
  { id: "project-2", label: /personal blog/i },
  { id: "experience", label: /experience · the road/i },
  { id: "toolkit", label: /toolkit/i },
  { id: "contact", label: /contact · mailbox/i },
  { id: "education", label: /education · the library/i },
] as const;

async function start(page: Page) {
  await page.goto("/?debug");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const button = page.getByRole("button", { name: /start engine/i });
  await expect(button).toBeVisible({ timeout: 60_000 });
  await button.click();
  await expect.poll(async () => (await snapshot(page)).phase).toBe("playing");
}

async function openMap(page: Page, isMobile: boolean) {
  const map = page.getByRole("button", { name: /map: fast travel/i });
  if (isMobile) await map.tap();
  else await map.click();
  await expect(page.getByRole("navigation", { name: /fast travel/i })).toBeVisible();
}

test("intro loads and Start engine begins the drive", async ({ page }) => {
  await start(page);
  await expect(page.getByText(/prayer wheels/i).first()).toBeAttached();
});

test("fast travel reaches every spot and each panel opens and closes", async ({ page, isMobile }) => {
  test.slow(); // seven round trips; software rendering in CI is slow
  await start(page);
  for (const spot of SPOTS) {
    await openMap(page, isMobile);
    await page.getByRole("navigation", { name: /fast travel/i }).getByRole("button", { name: spot.label }).click();
    await expect.poll(async () => (await snapshot(page)).zone, { message: `arrive in ${spot.id}` }).toBe(spot.id);

    // The on-screen prompt opens the panel (E on desktop, tap on phones). It springs in and scales on
    // hover, which never looks "stable" to Playwright at software-rendering frame rates, so check it
    // is visible and then dispatch the click directly.
    const prompt = page.getByRole("button", { name: spot.label }).last();
    await expect(prompt).toBeVisible();
    await prompt.dispatchEvent("click");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect.poll(async () => (await snapshot(page)).panel).toBe(spot.id);
    await expect(dialog.getByRole("button", { name: /close/i })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect.poll(async () => (await snapshot(page)).panel).toBeNull();
  }
});

test("the web spot is reachable and the map closes with Escape", async ({ page, isMobile }) => {
  await start(page);
  await openMap(page, isMobile);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: /fast travel/i })).toBeHidden();
  await openMap(page, isMobile);
  await page.getByRole("button", { name: /the web/i }).click();
  await expect(page.getByRole("navigation", { name: /fast travel/i })).toBeHidden();
});

test("swap between the car and walking", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: /get out and walk/i }).click();
  await expect.poll(async () => (await snapshot(page)).mode).toBe("foot");
  // the walker spawns beside the car, so the swap back is allowed straight away
  await page.getByRole("button", { name: /get back in the car/i }).click();
  await expect.poll(async () => (await snapshot(page)).mode).toBe("car");
});

test("Skip to the facts works from the intro without starting", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /skip to the facts/i }).click();
  const dialog = page.getByRole("dialog", { name: /the facts/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name: /experience/i })).toBeVisible();
  await expect(dialog.getByRole("link", { name: /linkedin/i })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: /start engine/i })).toBeAttached();
});

test("progress and settings survive a reload", async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    window.__game!.actions.collect(2);
    window.__game!.actions.toggleNight();
  });
  await page.reload();
  await expect(page.getByRole("button", { name: /start engine/i })).toBeVisible({ timeout: 60_000 });
  const s = await snapshot(page);
  expect(s.collected).toContain(2);
  expect(s.night).toBe(true);
});

test("without WebGL the page points to the classic site", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error -- narrowing the overloads is not useful in a test stub
    HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
      if (/webgl/.test(type)) return null;
      return original.call(this, type, ...rest);
    };
  });
  await page.goto("/");
  await expect(page.getByRole("alert").filter({ hasText: /can.t draw the 3d world/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /open the classic site/i })).toHaveAttribute("href", "/classic");
});

test("a lost graphics context shows the fallback", async ({ page }) => {
  await start(page);
  await page.evaluate(() => document.querySelector("canvas")!.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
  await expect(page.getByRole("alert").filter({ hasText: /graphics card took a break/i })).toBeVisible();
});

test("structured data describes the person", async ({ page }) => {
  await page.goto("/");
  const json = await page.locator('script[type="application/ld+json"]').first().textContent();
  const data = JSON.parse(json ?? "{}");
  // one document: @context at the top (some readers require it), entities in @graph
  expect(data["@context"]).toBe("https://schema.org");
  const person = data["@graph"].find((x: { "@type": string }) => x["@type"] === "Person");
  expect(person.name).toBe("Subodh Adhikari");
  expect(data["@graph"].map((x: { "@type": string }) => x["@type"])).toContain("WebSite");
});

import { test, expect } from "@playwright/test";

test("v2.2 public navigation and theme remain usable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Product navigation" });
  await expect(navigation.getByRole("link", { name: "Capabilities" })).toBeVisible();
  await navigation.getByRole("link", { name: "Capabilities" }).click();
  await expect(page).toHaveURL(/#features$/);
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator(".landing-header").getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("v2.2 workspace keeps analytical panels and ticket queue usable in both themes", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("admin@resolveit.example");
  await page.getByLabel("Password", { exact: true }).fill(process.env.DEMO_PASSWORD!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Service overview" })).toBeVisible();
  await expect(page.locator(".console-charts > .panel")).toHaveCount(3);
  await expect(page.getByRole("heading", { name: "Priority breakdown" })).toBeVisible();
  const panels = await page.locator(".console-charts > .panel").evaluateAll((nodes) =>
    nodes.map((node) => { const rect = node.getBoundingClientRect(); return { top: rect.top, bottom: rect.bottom }; }),
  );
  expect(Math.max(...panels.map((p) => p.top)) - Math.min(...panels.map((p) => p.top))).toBeLessThan(3);
  const recent = await page.locator(".console-recent").boundingBox();
  expect(recent).not.toBeNull();
  expect(recent!.y).toBeGreaterThanOrEqual(Math.max(...panels.map((p) => p.bottom)) - 1);
  for (const theme of ["light", "dark"]) {
    await page.getByRole("button", { name: "Switch to " + theme + " theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    for (const width of [390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(page.getByRole("heading", { name: "Ticket activity" })).toBeVisible();
    }
  }
  await page.getByRole("link", { name: "All tickets", exact: true }).click();
  await expect(page.getByRole("table", { name: "Support tickets" })).toBeVisible();
  await page.locator("a.subject").first().click();
  await expect(page.getByRole("region", { name: "Incident summary" })).toBeVisible();
  const notes = page.getByRole("button", { name: "Internal notes" });
  await notes.click();
  await expect(notes).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Internal notes are visible to authorized support staff only.", { exact: true })).toBeVisible();
});

test("v2.2 landing sections reveal again when scrolling in either direction", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const card = page.locator(".landing-feature").first();
  await expect(card).toHaveAttribute("data-reveal-state", "waiting");
  await expect(card).toHaveCSS("opacity", "1");
  await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(card).toHaveAttribute("data-reveal-state", "shown");
  await expect(card).toHaveCSS("animation-name", "landing-reveal-fade");
  await expect(card).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(card).toHaveAttribute("data-reveal-state", "waiting");
  await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(card).toHaveAttribute("data-reveal-state", "shown");
  await expect(card).toHaveCSS("animation-name", "landing-reveal-fade");
  await expect(card).toHaveCSS("opacity", "1");
});

test("v2.2 scroll reveal respects reduced motion and keeps content visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const card = page.locator(".landing-feature").first();
  await expect(card).toHaveCSS("opacity", "1");
  await expect(card.locator(".landing-feature-copy")).toHaveCSS("transform", "none");
  await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(card).toHaveCSS("opacity", "1");
});

test("v2.2 premium landing animates the hero and product visualization", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const hero = page.locator(".landing-hero-copy");
  await expect(hero).toHaveAttribute("data-reveal-state", "shown");
  await expect(hero.locator("h1")).toHaveCSS("animation-delay", "0.09s, 0.09s");
  const preview = page.locator("#product-preview");
  await preview.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect(preview).toHaveAttribute("data-reveal-state", "shown");
  await expect(preview.locator(".lp-chart-trace")).toHaveCSS("animation-name", "lp-chart-draw");
  await expect(page.locator(".landing-header")).toHaveCSS("position", "sticky");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(preview).not.toHaveAttribute("data-reveal-state", /.+/);
  await expect(preview).toHaveCSS("opacity", "1");
});

test("v2.2 top reading progress tracks scrolling in both directions and themes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const bar = page.locator(".landing-scroll-progress");
  const track = page.locator(".landing-scroll-track");
  await expect(track).toHaveCSS("position", "fixed");
  await expect(track).toHaveCSS("top", "0px");
  await expect(track).toHaveCSS("height", "4px");
  const ratio = () => bar.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a);
  const scrollToRatio = (fraction: number) => page.evaluate((value) => {
    document.documentElement.style.scrollBehavior = "auto";
    const scroller = document.scrollingElement ?? document.documentElement;
    window.scrollTo(0, (scroller.scrollHeight - scroller.clientHeight) * value);
  }, fraction);
  for (const theme of ["dark", "light"]) {
    if (theme === "light") {
      await page.getByRole("button", { name: "Switch to light theme" }).click();
    }
    for (const value of [0, 0.25, 0.6, 1, 0.4, 0]) {
      await scrollToRatio(value);
      await expect.poll(async () => Math.abs((await ratio()) - value)).toBeLessThan(0.015);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  // Deferred sections can replace their intrinsic height estimates when
  // they enter the viewport. Verify the indicator against the live
  // scroll range first, then verify the requested position after settling.
  const mobileProgress = () => bar.evaluate((el) => {
    const scroller = document.scrollingElement ?? document.documentElement;
    const range = scroller.scrollHeight - scroller.clientHeight;
    return {
      actual: range > 0 ? scroller.scrollTop / range : 0,
      displayed: new DOMMatrixReadOnly(getComputedStyle(el).transform).a,
    };
  });
  for (const target of [0.5, 1, 0.25, 0]) {
    await scrollToRatio(target);
    await expect.poll(async () => {
      const {actual, displayed} = await mobileProgress();
      return Math.abs(displayed - actual);
    }).toBeLessThan(0.015);
    await expect.poll(async () => {
      const {actual, displayed} = await mobileProgress();
      // Re-target only if materializing a deferred section moved the
      // requested fractional position. The next poll verifies both values.
      if (Math.abs(actual - target) >= 0.015) await scrollToRatio(target);
      return Math.max(Math.abs(actual - target), Math.abs(displayed - target));
    }).toBeLessThan(0.015);
  }
});

test("v2.2 ambient particles render without capturing controls and respect reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const canvas = page.locator("canvas.landing-particles");
  await expect(canvas).toHaveCSS("pointer-events", "none");
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
  await expect.poll(() => canvas.evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const ctx = c.getContext("2d");
    if (!ctx || c.width < 300 || c.height < 300) return false;
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 20) return true;
    return false;
  })).toBe(true);
  await page.mouse.move(300, 250);
  const follower = page.locator(".landing-cursor-follower");
  await expect(follower).toHaveAttribute("data-active", "true");
  await expect(follower).toHaveCSS("pointer-events", "none");
  await page.mouse.move(600, 350);
  await expect.poll(() => follower.evaluate((el) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).m41 - 600))).toBeLessThan(2);
  await page.mouse.move(300, 250);
  await expect.poll(() => canvas.evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const ctx = c.getContext("2d");
    if (!ctx) return 0;
    return ctx.getImageData(Math.floor(300 * c.width / c.clientWidth),
      Math.floor(250 * c.height / c.clientHeight), 1, 1).data[3];
  })).toBeGreaterThan(5);
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("data-motion", "off");
  await expect(page.locator(".landing-cursor-follower")).toHaveAttribute("data-active", "false");
});

test("v2.2 smooth progress settles accurately after scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const bar = page.locator(".landing-scroll-progress");
  for (const fraction of [0.65, 0.2, 1, 0]) {
    await page.evaluate((target) => {
      document.documentElement.style.scrollBehavior = "auto";
      const scroller = document.scrollingElement ?? document.documentElement;
      window.scrollTo(0, target * (scroller.scrollHeight - scroller.clientHeight));
    }, fraction);
    await expect.poll(async () => Math.abs(
      await bar.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a) - fraction,
    )).toBeLessThan(0.015);
  }
});

test("v2.2 footer links and optional particle motion work with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  const canvas = page.locator(".landing-particles");
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("data-motion", "off");
  await expect(footer.getByRole("navigation", { name: "Footer product" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "Create an account" })).toHaveAttribute("href", "/register");
  const setting = footer.getByLabel("Interactive effects");
  await setting.selectOption("on");
  await expect(canvas).toHaveAttribute("data-motion", "on");
  await page.mouse.move(400, 250);
  await expect(page.locator(".landing-cursor-follower")).toHaveAttribute("data-active", "true");
  await setting.selectOption("off");
  await expect(canvas).toHaveAttribute("data-motion", "off");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await footer.getByRole("link", { name: "Back to top" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);
});

test("v2.2 editorial product tour switches real illustrative views and FAQ is keyboard accessible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const tour = page.getByRole("group", { name: "Product preview view" });
  await tour.getByRole("button", { name: "Ticket queue" }).click();
  await expect(tour.getByRole("button", { name: "Ticket queue" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".lp-sample-row")).toHaveCount(3);
  await tour.getByRole("button", { name: "Knowledge base" }).click();
  await expect(page.locator(".lp-sample-guides > div")).toHaveCount(3);
  await tour.getByRole("button", { name: "Overview" }).click();
  await expect(page.locator(".lp-metrics > div")).toHaveCount(4);
  const question = page.locator("#faq summary").first();
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#faq details").first()).toHaveAttribute("open", "");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("v2.2 signature incident story demonstrates report, resolve and restore", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const story = page.getByRole("group", { name: "Illustrative incident stages" });
  await expect(story.getByRole("button", { name: "Report" })).toHaveAttribute("aria-pressed", "true");
  await story.getByRole("button", { name: "Resolve" }).click();
  await expect(page.locator(".signature-status")).toHaveText("In progress");
  await story.getByRole("button", { name: "Restore" }).click();
  await expect(page.locator(".signature-status")).toHaveText("Closed");
  await expect(page.locator(".signature-stage-caption")).toContainText("Resolution confirmed");
  await story.getByRole("button", { name: "Report" }).click();
  await expect(page.locator(".signature-status")).toHaveText("Open");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("v2.2 sample tour search, filters, guide expansion and quick actions are functional", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const tour = page.getByRole("group", { name: "Product preview view" });
  await tour.getByRole("button", { name: "Ticket queue" }).click();
  await page.getByLabel("Search sample tickets").fill("VPN");
  await expect(page.locator(".lp-sample-row")).toHaveCount(1);
  await page.getByLabel("Filter sample ticket status").selectOption("Resolved");
  await expect(page.getByText("No matching sample tickets.", { exact: false })).toBeVisible();
  await page.getByLabel("Search sample tickets").clear();
  await expect(page.locator(".lp-sample-row")).toHaveCount(1);
  await tour.getByRole("button", { name: "Knowledge base" }).click();
  await page.getByLabel("Filter sample guide category").selectOption("Hardware");
  await expect(page.locator(".lp-sample-guides > div")).toHaveCount(1);
  await page.getByRole("button", { name: "Read guide" }).click();
  await expect(page.getByText("Check monitor power and the selected input source.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Track requests" })).toHaveAttribute("href", "/login");
  await expect(page.getByRole("link", { name: "Find answers" })).toHaveAttribute("href", "/login");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("compact landing retains functional feature routes and clearable sample filters", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Open tickets", exact: true })).toHaveAttribute("href", "/login");
  await expect(page.getByRole("link", { name: "Create account", exact: true })).toHaveAttribute("href", "/register");
  const tour = page.getByRole("group", { name: "Product preview view" });
  await tour.getByRole("button", { name: "Ticket queue" }).click();
  await page.getByLabel("Search sample tickets").fill("nonexistent");
  await expect(page.locator(".lp-sample-row")).toHaveCount(0);
  await page.getByRole("button", { name: "Clear filters", exact: true }).click();
  await expect(page.locator(".lp-sample-row")).toHaveCount(3);
  await tour.getByRole("button", { name: "Overview" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".lp-breakdown")).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("v2.2 priority simulator, FAQ search and developer profiles", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const lab = page.locator("#simulation");
  await lab.getByLabel("Example scenario").selectOption("2");
  await expect(lab.locator(".lab-priority")).toContainText("P1");
  await lab.getByRole("button", { name: "Simulate submission" }).click();
  await expect(lab.getByText("Simulated ticket created")).toBeVisible();
  await lab.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(lab.locator(".lab-priority")).toContainText("P2");
  const faq = page.locator("#faq");
  await expect(faq.locator("details")).toHaveCount(6);
  await faq.getByRole("button", { name: "View all 18 questions" }).click();
  await expect(faq.locator("details")).toHaveCount(18);
  await faq.getByLabel("Topic", { exact: true }).selectOption("Tickets");
  await expect(faq.locator("details")).toHaveCount(5);
  await faq.getByLabel("Search frequently asked questions").fill("priority");
  await expect(faq.locator("details")).toHaveCount(1);
  const profiles = page.getByRole("region", { name: "Developer profiles" });
  await expect(profiles.getByRole("link", { name: /LinkedIn/ })).toHaveAttribute("href", "https://www.linkedin.com/in/randy-m-alonzo/");
  await expect(profiles.getByRole("link", { name: /GitHub/ })).toHaveAttribute("href", "https://github.com/ailevated-randy-alonzo");
  await expect(profiles.getByRole("link", { name: /AWS Builder Center/ })).toHaveAttribute("href", "https://builder.aws.com/community/@ranbyruz");
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
test("v2.2 explicit effects opt-in enables scroll reveal even when system motion is reduced", async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await expect(page.locator(".landing")).toHaveAttribute("data-reveal-motion","off");
  await page.getByRole("button",{name:"Enable interactive effects"}).click();
  await expect(page.locator(".landing")).toHaveAttribute("data-reveal-motion","on");
  const lab=page.locator(".lab-frame");
  await lab.evaluate(el=>el.scrollIntoView({block:"center"}));
  await expect(lab).toHaveAttribute("data-reveal-state","shown");
  await expect(lab).toHaveCSS("animation-name","none");
  await expect(lab).toHaveCSS("opacity","1");
  await page.getByLabel("Interactive effects").selectOption("off");
  await expect(page.locator(".landing")).toHaveAttribute("data-reveal-motion","off");
  await expect(lab).toHaveCSS("opacity","1");
});

test("v2.2 guided workflow sandbox respects assignment and role transitions", async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await page.locator("#simulation").getByRole("button",{name:"Simulate submission"}).click();
  const workflow=page.getByRole("region",{name:"Guided workflow simulator"});
  await expect(workflow.getByRole("button",{name:"Start work",exact:true})).toHaveCount(0);
  await workflow.getByRole("button",{name:"Assign technician",exact:true}).click();
  await expect(workflow.locator(".workflow-ticket")).toContainText("Demo technician");
  await workflow.getByRole("button",{name:"Technician",exact:true}).click();
  await expect(workflow.getByRole("button",{name:"Technician",exact:true})).toHaveAttribute("aria-pressed","true");
  await workflow.getByRole("button",{name:"Start work",exact:true}).click();
  await expect(workflow.locator(".workflow-status")).toHaveText("In progress");
  await workflow.getByRole("button",{name:"Mark pending"}).click();
  await expect(workflow.locator(".workflow-status")).toHaveText("Pending");
  await workflow.getByRole("button",{name:"Mark resolved"}).click();
  await expect(workflow.locator(".workflow-status")).toHaveText("Resolved");
  await workflow.getByRole("button",{name:"Requester",exact:true}).click();
  await workflow.getByRole("button",{name:"Close ticket"}).click();
  await expect(workflow.locator(".workflow-status")).toHaveText("Closed");
  await expect(workflow.getByRole("button",{name:"Start work",exact:true})).toHaveCount(0);
  await workflow.getByRole("button",{name:"Restart workflow"}).click();
  await expect(workflow.locator(".workflow-status")).toHaveText("Open");
});
test("v2.2 public navigation indicates current section", async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/");
  const nav=page.getByRole("navigation",{name:"Product navigation"});
  await nav.getByRole("link",{name:"Try demo",exact:true}).click();
  await expect(nav.getByRole("link",{name:"Try demo",exact:true})).toHaveAttribute("aria-current","location");
  await nav.getByRole("link",{name:"FAQ",exact:true}).click();
  await expect(nav.getByRole("link",{name:"FAQ",exact:true})).toHaveAttribute("aria-current","location");
});

test("v2.2 client inquiries use real profile links and FAQ stays compact", async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/");
  const nav=page.getByRole("navigation",{name:"Product navigation"});
  await nav.getByRole("link",{name:"Contact",exact:true}).click();
  const contact=page.locator("#contact");
  await expect(contact.getByRole("link",{name:/Connect on LinkedIn/})).toHaveAttribute("href","https://www.linkedin.com/in/randy-m-alonzo/");
  await expect(contact.getByRole("link",{name:/View my projects/})).toHaveAttribute("href","https://github.com/ailevated-randy-alonzo");
  await expect(contact.getByRole("link",{name:/Connect on LinkedIn/})).toHaveAttribute("rel","noopener noreferrer");
  const faq=page.locator("#faq");
  await expect(faq.locator("details")).toHaveCount(6);
  await faq.getByRole("button",{name:"View all 18 questions"}).click();
  await expect(faq.locator("details")).toHaveCount(18);
  await faq.getByRole("button",{name:"Show fewer questions"}).click();
  await expect(faq.locator("details")).toHaveCount(6);
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});


test("flagship product preview opens a sample incident from the dashboard and queue", async ({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/");
  const preview=page.getByRole("region",{name:"Illustrative workspace"});
  await preview.getByRole("button",{name:/RIT-000128.*VPN connection issue/}).click();
  const inspector=preview.getByRole("region",{name:"Sample ticket details"});
  await expect(inspector).toBeVisible();
  await expect(inspector.getByRole("heading",{name:"VPN connection issue"})).toBeVisible();
  await expect(inspector).toContainText("Rowan Finch");
  await inspector.getByRole("button",{name:"Close details"}).click();
  await expect(inspector).toHaveCount(0);
  await preview.getByRole("button",{name:"Account access request",exact:true}).click();
  await expect(inspector).toContainText("Unassigned");
  await page.getByLabel("Search sample tickets").fill("Outlook");
  await expect(inspector).toHaveCount(0);
  await preview.getByRole("button",{name:"Outlook synchronization",exact:true}).click();
  await expect(inspector).toContainText("Resolved");
  for(const width of [320,390,768,1024,1440,1920]){
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});


test("cinematic journey follows native scroll and remains manually operable", async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/");
  const journey=page.locator("#how-it-works");
  await expect(journey).toHaveAttribute("data-scroll-driven","true");
  const stages=journey.getByRole("group",{name:"Resolution story stages"});
  await journey.locator('[data-journey-chapter="2"]').evaluate(el=>{
    const header=document.querySelector(".landing-header")?.getBoundingClientRect().bottom ?? 0;
    const box=el.getBoundingClientRect();
    window.scrollTo({top:window.scrollY+box.top+box.height/2-(header+(innerHeight-header)*.5),behavior:"instant"});
  });
  await expect(stages.getByRole("button",{name:"Restore service"})).toHaveAttribute("aria-pressed","true");
  await expect(journey.locator(".journey-record")).toContainText("Resolution recorded");
  await expect(journey.locator(".journey-visual")).toHaveCSS("position","sticky");
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(journey).toHaveAttribute("data-scroll-driven","false");
  await stages.getByRole("button",{name:"Confirm and close"}).click();
  await expect(journey.locator(".journey-record")).toContainText("Closure confirmed");
  await expect(journey.locator(".journey-visual")).not.toHaveCSS("position","sticky");
  await page.setViewportSize({width:390,height:844});
  await stages.getByRole("button",{name:"Report the issue"}).click();
  await expect(journey.locator(".journey-record")).toContainText("Ticket submitted");
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test("cinematic metric values and navigation indicator remain available with motion disabled", async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/");
  const preview=page.locator("#product-preview");
  await expect(preview.locator(".metric-visual")).toHaveText(["128","34","12","82"]);
  const nav=page.getByRole("navigation",{name:"Product navigation"});
  await nav.getByRole("link",{name:"Capabilities",exact:true}).click();
  await expect(nav).toHaveAttribute("data-indicator","on");
  await expect(nav.locator(".cinematic-nav-indicator")).toHaveCSS("opacity","1");
});


test("precision: simulator remains fully visible through focused control replacement", async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/");
  const lab=page.locator(".lab-frame");
  await lab.getByRole("button",{name:"Simulate submission"}).click();
  const workflow=page.getByRole("region",{name:"Guided workflow simulator"});
  // Sample every rendered frame during actual interaction; animation can
  // otherwise finish before a single Playwright assertion sees the defect.
  await lab.evaluate(el=>{
    const monitor = { minimum:1, replayed:false, active:true };
    (window as Window & {__labMonitor?:typeof monitor}).__labMonitor=monitor;
    const sample=()=>{
      if(!monitor.active)return;
      monitor.minimum=Math.min(monitor.minimum,Number(getComputedStyle(el).opacity));
      if(getComputedStyle(el).animationName!=="none")monitor.replayed=true;
      requestAnimationFrame(sample);
    };
    sample();
  });
  await workflow.getByRole("button",{name:"Assign technician",exact:true}).click();
  await expect(workflow.locator(".workflow-ticket")).toContainText("Demo technician");
  await workflow.getByRole("button",{name:"Technician",exact:true}).click();
  await expect(workflow.getByRole("button",{name:"Technician",exact:true})).toHaveAttribute("aria-pressed","true");
  await workflow.getByRole("button",{name:"Start work",exact:true}).click();
  await workflow.getByRole("button",{name:"Mark resolved"}).click();
  await workflow.getByRole("button",{name:"Requester",exact:true}).click();
  await workflow.getByRole("button",{name:"Close ticket"}).click();
  await expect(workflow.locator(".workflow-status")).toHaveText("Closed");
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const observed=await page.evaluate(()=>{
    const monitor=(window as Window & {__labMonitor?:{minimum:number;replayed:boolean;active:boolean}}).__labMonitor!;
    monitor.active=false;
    return {minimum:monitor.minimum,replayed:monitor.replayed};
  });
  expect(observed.minimum).toBe(1);
  expect(observed.replayed).toBe(false);
  await expect(lab).toHaveAttribute("data-reveal-state","settled");
});
test("precision: workflow illustration retains a readable aspect ratio across themes and widths", async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  const path=page.locator("svg.journey-path");
  for(const width of [320,390,768,1024,1440,1920]){
    await page.setViewportSize({width,height:900});
    const dimensions=await path.evaluate(el=>{
      const box=el.getBoundingClientRect();
      return {width:box.width,height:box.height};
    });
    expect(dimensions.height).toBeGreaterThan(48);
    expect(dimensions.width/dimensions.height).toBeCloseTo(360/92,1);
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.getByRole("button",{name:"Switch to light theme"}).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme","light");
  const dimensions=await path.boundingBox();
  expect(dimensions!.height).toBeGreaterThan(48);
});


test("precision V2 editorial sections retain useful links and responsive layout",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  const features=page.locator("#features");
  await expect(features.locator(".landing-feature")).toHaveCount(4);
  await expect(features.locator(".feature-action")).toHaveCount(4);
  const teams=page.locator("#teams");
  await expect(teams.locator(".landing-role")).toHaveCount(3);
  await teams.getByRole("link",{name:"Explore role-based actions"}).click();
  await expect(page).toHaveURL(/#simulation$/);
  for(const width of [320,390,768,1024,1440,1920]){
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});


test("portfolio case study and private inquiry draft are functional", async({page,context})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "ResolveIT | IT Service Desk & Ticket Management");
  const study=page.locator("#case-study");
  await expect(study.getByRole("list",{name:"Application architecture"}).getByRole("listitem")).toHaveCount(3);
  await expect(study.getByRole("link",{name:"View source repository"})).toHaveAttribute("href","https://github.com/ailevated-randy-alonzo/ResolveIT");
  await study.getByRole("link",{name:"Discuss your project"}).click();
  const contact=page.locator("#contact");
  await contact.getByText("Prepare your project brief",{exact:true}).click();
  await contact.getByLabel("Project type").selectOption("Internal business tool");
  await contact.getByLabel("What would you like to improve?").fill("Reduce manual request tracking");
  await contact.getByLabel("Who will use it?").fill("IT team");
  const preview=contact.getByLabel("Message preview");
  await expect(preview).toHaveValue(/Project type: Internal business tool/);
  await expect(preview).toHaveValue(/Reduce manual request tracking/);
  await expect(preview).toHaveValue(/Intended users: IT team/);
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  await contact.getByRole("button",{name:"Copy project brief"}).click();
  await expect(contact.getByRole("status")).toContainText("Copied.");
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toContain("Reduce manual request tracking");
  await page.reload();
  await contact.getByText("Prepare your project brief",{exact:true}).click();
  await expect(contact.getByLabel("What would you like to improve?")).toHaveValue("");
  for(const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});


test("operations workspace preserves metric links, accessible navigation and daily counts",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/login");
  await page.getByLabel("Email address").fill("admin@resolveit.example");
  await page.getByLabel("Password",{exact:true}).fill(process.env.DEMO_PASSWORD!);
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Service overview"})).toBeVisible();
  await expect(page.locator(".operations-scope")).toHaveText("All active records");
  await expect(page.locator('.console-stats [data-metric="open"]')).toHaveAttribute("href","/app/tickets?status=OPEN_WORK");
  await page.getByText("View daily counts (accessible summary)",{exact:true}).click();
  await expect(page.getByRole("table",{name:"Daily ticket counts in UTC"}).locator("tbody tr")).toHaveCount(7);
  await page.getByRole("button",{name:"Collapse sidebar"}).click();
  await expect(page.getByRole("navigation",{name:"Workspace navigation"}).getByRole("link",{name:"All tickets",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Find a workspace page"}).click();
  await page.getByRole("textbox",{name:"Filter workspace pages"}).fill("Audit log");
  await page.getByRole("textbox",{name:"Filter workspace pages"}).press("Enter");
  await expect(page).toHaveURL(/\/app\/admin\/audit$/);
  await page.getByRole("button",{name:"Expand sidebar"}).click();
  await page.getByRole("button",{name:"Account menu"}).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button",{name:"Account menu"})).toBeFocused();
  for(const width of [320,390,768,1024,1440,1920]){
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});


test("ticket workspace supports compact density and independently removable URL filters",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/login");
  await page.getByLabel("Email address").fill("admin@resolveit.example");
  await page.getByLabel("Password",{exact:true}).fill(process.env.DEMO_PASSWORD!);
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await page.getByRole("link",{name:"All tickets",exact:true}).click();
  const queue=page.getByRole("region",{name:"Ticket management"});
  await expect(queue.getByRole("table",{name:"Support tickets"})).toBeVisible();
  await expect(queue).toHaveAttribute("data-density","compact");
  await queue.getByRole("button",{name:"Comfortable rows"}).click();
  await expect(queue).toHaveAttribute("data-density","comfortable");
  await queue.getByRole("button",{name:"Compact rows"}).click();
  await queue.getByLabel("Filter status").selectOption("OPEN_WORK");
  await queue.getByLabel("Filter priority").selectOption("P2");
  await expect(queue.getByRole("button",{name:"Remove Status: Open work"})).toBeVisible();
  await queue.getByRole("button",{name:"Remove Priority: P2 High"}).click();
  await expect(queue.getByLabel("Filter priority")).toHaveValue("");
  await expect(queue.getByLabel("Filter status")).toHaveValue("OPEN_WORK");
  await queue.getByRole("button",{name:"Clear filters",exact:true}).click();
  await expect(queue.getByLabel("Filter status")).toHaveValue("");
  await queue.getByLabel("Search tickets").fill("no-match-resolveit-qa-000");
  await expect(queue.getByText("No tickets match your filters",{exact:true})).toBeVisible();
  await queue.getByRole("button",{name:"Clear filters",exact:true}).click();
  await expect(queue.getByRole("table",{name:"Support tickets"})).toBeVisible();
  for(const width of [320,390,768,1024,1440,1920]){
    await page.setViewportSize({width,height:900});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});


test("complete workspace: guided request and live knowledge preview do not save records",async({page})=>{
  await page.goto("/login");
  await page.getByLabel("Email address").fill("admin@resolveit.example");
  await page.getByLabel("Password",{exact:true}).fill(process.env.DEMO_PASSWORD!);
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Service overview"})).toBeVisible();
  await page.goto("/app/tickets/new");
  await expect(page.getByRole("complementary",{name:"Ticket submission guidance"})).toBeVisible();
  await page.getByRole("combobox",{name:"Impact",exact:true}).selectOption("HIGH");
  await expect(page.getByRole("combobox",{name:"Impact",exact:true})).toHaveValue("HIGH");
  await page.getByRole("combobox",{name:"Urgency",exact:true}).selectOption("HIGH");
  await expect(page.getByRole("combobox",{name:"Urgency",exact:true})).toHaveValue("HIGH");
  await expect(page.locator(".priority-preview")).toContainText("P1 Critical");
  await page.goto("/app/knowledge/new");
  await page.getByLabel("Article body").fill("## Symptoms\nSample issue\n## Troubleshooting steps\n1. Check the connection");
  const preview=page.locator(".editor-preview");
  await expect(preview.getByRole("heading",{name:"Symptoms"})).toBeVisible();
  await expect(preview.getByText("Check the connection")).toBeVisible();
  await page.goto("/app/knowledge");
  await expect(page.locator(".article-card").first()).toBeVisible();
  await page.locator(".article-card").first().click();
  const outline=page.getByRole("navigation",{name:"In this article"});
  await expect(outline).toBeVisible();
  await outline.getByRole("button").first().click();
  await expect(page.locator(".knowledge-reader .article-prose :focus")).toBeVisible();
  for(const route of ["/app/admin/users","/app/admin/categories","/app/admin/audit","/app/notifications","/app/settings"]){
    await page.goto(route);
    await expect(page.locator("#content h1")).toBeVisible();
    for(const width of [390,768,1440]){
      await page.setViewportSize({width,height:900});
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
  }
});
test("authentication offers requester context and return link",async({page})=>{
  await page.goto("/register");
  await expect(page.getByText("New accounts are registered as requesters.",{exact:false})).toBeVisible();
  await page.getByRole("button",{name:"Show password"}).click();
  await expect(page.getByRole("button",{name:"Hide password"})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("link",{name:"Back to ResolveIT",exact:true}).click();
  await expect(page).toHaveURL(/\/$/);
});


test("mobile performance: default effects are static and explicit opt-in remains available", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/");
  const landing=page.locator(".landing");
  const canvas=page.locator(".landing-particles");
  await expect(landing).toHaveAttribute("data-reveal-motion","off");
  await expect(canvas).toHaveAttribute("data-motion","off");
  await expect(canvas).toHaveAttribute("data-static","mobile");
  await expect(page.getByRole("heading",{name:"IT support. Made simple."})).toBeVisible();
  await page.getByRole("button",{name:"Enable interactive effects"}).click();
  await expect(landing).toHaveAttribute("data-reveal-motion","on");
  await expect(canvas).toHaveAttribute("data-motion","on");
  await expect(canvas).toHaveAttribute("data-static","canvas");
  await page.getByLabel("Interactive effects").selectOption("system");
  await expect(canvas).toHaveAttribute("data-motion","off");
  await page.setViewportSize({width:1440,height:900});
  await expect(canvas).toHaveAttribute("data-motion","on");
  await expect(landing).toHaveAttribute("data-reveal-motion","on");
});


test("performance: public build assets negotiate compression without changing decoded content", async ({page}) => {
  await page.goto("/");
  const stylesheet = await page.locator('link[rel="stylesheet"][href*="/assets/index-"]').first().getAttribute("href");
  const script = await page.locator('script[type="module"][src*="/assets/index-"]').first().getAttribute("src");
  expect(stylesheet).toBeTruthy();
  expect(script).toBeTruthy();
  for (const url of [stylesheet!, script!]) {
    const plain = await page.request.get(url, {headers:{"Accept-Encoding":"identity"}});
    expect(plain.ok()).toBe(true);
    expect(plain.headers()["content-encoding"]).toBeUndefined();
    for (const encoding of ["br","gzip"]) {
      const compressed = await page.request.get(url, {headers:{"Accept-Encoding":encoding}});
      expect(compressed.ok()).toBe(true);
      expect(compressed.headers()["content-encoding"]).toBe(encoding);
      expect(compressed.headers()["vary"]).toContain("Accept-Encoding");
      expect(compressed.headers()["content-type"]).toBe(plain.headers()["content-type"]);
      expect(await compressed.text()).toBe(await plain.text());
    }
  }
});


test("performance: mobile deferred sections keep anchored navigation and accessible controls", async ({page}) => {
  await page.setViewportSize({width:412,height:823});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/");
  const main=page.locator(".landing");
  await expect(main).toHaveAttribute("data-reveal-motion","off");
  await expect(page.locator("#features")).toHaveCSS("content-visibility","auto");
  const nav=page.getByRole("navigation",{name:"Product navigation"});
  await nav.getByRole("link",{name:"FAQ",exact:true}).click();
  await expect(page).toHaveURL(/#faq$/);
  const search=page.getByRole("textbox",{name:"Search frequently asked questions"});
  await search.fill("priority");
  await expect(search).toHaveValue("priority");
  await expect(page.locator("#faq details")).not.toHaveCount(0);
  await nav.getByRole("link",{name:"Contact",exact:true}).click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.getByRole("heading",{name:"Have a project in mind?"})).toBeVisible();
  await page.locator("#contact summary").click();
  await expect(page.locator("#brief-goal")).toBeVisible();
  await page.getByRole("link",{name:"Back to top"}).click();
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBeLessThan(5);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator("#features")).toHaveCSS("content-visibility","visible");
});

test("public discovery: robots rules and local font preload are served", async ({page})=>{
  await page.goto("/");
  const robots=await page.request.get("/robots.txt");
  expect(robots.ok()).toBe(true);
  expect(robots.headers()["content-type"]).toContain("text/plain");
  expect(await robots.text()).toContain("Disallow: /app/");
  const preload=page.locator('link[rel="preload"][as="font"][href*="inter-latin-wght-normal-"]');
  await expect(preload).toHaveCount(1);
  const font=await page.request.get((await preload.getAttribute("href"))!);
  expect(font.ok()).toBe(true);
  expect(font.headers()["content-type"]).toContain("font/woff2");
});

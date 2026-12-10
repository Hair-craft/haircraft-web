import { expect, test } from "@playwright/test";

/**
 * Phone speed (2026-12-10): pages download only the font files they draw with. Merriweather
 * italic is not preloaded (it was 98 KB on every page), and the ₹ sign comes from the 1.3 KB
 * `hc-rupee.woff2` instead of the fonts' extended files (21–94 KB).
 */
for (const path of ["/shop", "/cart", "/faq"]) {
  test(`${path} downloads no italic or extended font files`, async ({ page }) => {
    const fonts: string[] = [];
    page.on("response", (r) => {
      if (r.url().includes(".woff2")) fonts.push(new URL(r.url()).pathname.split("/").pop()!);
    });
    await page.goto(path, { waitUntil: "networkidle" });

    // Which @font-face each downloaded file belongs to.
    const faces = await page.evaluate(() => {
      const out: { file: string; style: string; range: string }[] = [];
      for (const sheet of document.styleSheets) {
        let rules: CSSRuleList;
        try {
          rules = sheet.cssRules;
        } catch {
          continue;
        }
        for (const rule of rules) {
          if (!(rule instanceof CSSFontFaceRule)) continue;
          const file = rule.style.getPropertyValue("src").match(/([^/"()]+\.woff2)/)?.[1];
          if (file)
            out.push({
              file,
              style: rule.style.getPropertyValue("font-style"),
              range: rule.style.getPropertyValue("unicode-range"),
            });
        }
      }
      return out;
    });

    expect(fonts.length).toBeGreaterThan(0);
    for (const file of fonts) {
      const face = faces.find((f) => f.file === file);
      expect(face?.style, `${file} is italic`).not.toBe("italic");
      expect(face?.range ?? "", `${file} is an extended file`).not.toMatch(/^U\+100-/i);
    }
  });
}

test("the ₹ sign has its own small font", async ({ request }) => {
  const res = await request.get("/fonts/hc-rupee.woff2");
  expect(res.status()).toBe(200);
  expect((await res.body()).length).toBeLessThan(4096);
});

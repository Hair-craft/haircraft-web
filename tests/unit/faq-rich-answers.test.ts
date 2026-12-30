import { describe, expect, it } from "vitest";
import { faqJsonLd } from "@/components/home/content";
import { faqGroups, homeFaqs } from "@/content/faq";
import { faqAnswerHtml } from "@/lib/info/faq-answer-html";
import { htmlText } from "@/lib/info/html-text";
import { plainText } from "@/lib/info/rich-text";

// FAQ answers from the admin's formatting box (owner, 2026-12-30).
describe("FAQ answers with formatting", () => {
  it("keeps the formatting box's formatting", () => {
    const html =
      "<p><strong>B</strong> <em>I</em> <u>U</u></p><ol><li>one</li></ol><ul><li>two</li></ul>" +
      '<h3>H</h3><p style="text-align:center">mid</p>';
    expect(faqAnswerHtml(html)).toBe(html);
  });

  it("removes anything unsafe, keeping the words of bad links", () => {
    expect(
      faqAnswerHtml(
        '<p onmouseover="x()">Hi<script>alert(1)</script><img src="x" onerror="y()"><iframe src="z"></iframe></p>' +
          '<p><a href="javascript:alert(1)">bad</a> <a href="//evil.com">pr</a></p>',
      ),
    ).toBe("<p>Hi</p><p>bad pr</p>");
  });

  it("shop links stay in the tab; other sites open a new one", () => {
    expect(
      faqAnswerHtml(
        '<p><a href="/returns" target="_blank">R</a> <a href="https://x.com">X</a></p>',
      ),
    ).toBe(
      '<p><a href="/returns">R</a> <a href="https://x.com" target="_blank" rel="noopener noreferrer">X</a></p>',
    );
  });

  it("answers with the old marks (the shop's own list) become the same HTML", () => {
    expect(faqAnswerHtml("See **Shipping** & [our page](/shipping).")).toBe(
      '<p>See <strong>Shipping</strong> &amp; <a href="/shipping">our page</a>.</p>',
    );
    for (const faq of [...homeFaqs, ...faqGroups(null).flatMap((g) => g.faqs)]) {
      const html = faqAnswerHtml(faq.answer);
      expect(html.startsWith("<p>")).toBe(true);
      expect(htmlText(html)).toBe(plainText(faq.answer).replace(/\s+/g, " ").trim());
    }
  });

  it("search engines' FAQ data gets the plain words", () => {
    const data = faqJsonLd([
      {
        question: "Q?",
        answer: "<p>A <strong>b</strong> &amp; c</p><ul><li>one</li><li>two</li></ul>",
      },
      { question: "Old?", answer: "Old **mark** [link](/x)" },
    ]);
    expect(data.mainEntity.map((q) => q.acceptedAnswer.text)).toEqual([
      "A b & c one two",
      "Old mark link",
    ]);
  });
});

import { describe, expect, it } from "vitest";

import {
  cleanPastedHtml,
  sanitizeContentHtml,
} from "@/features/content/utils/content-html";

describe("pasted content alignment", () => {
  it("preserves supported text alignment and normalizes document styles", () => {
    const result = cleanPastedHtml(`
      <p style="text-align: center; color: red">Centered</p>
      <p align="right">Right aligned</p>
      <div style="text-align: justify"><p>Justified</p></div>
      <p style="text-align: start">Start aligned</p>
    `);
    const parsed = new DOMParser().parseFromString(result, "text/html");

    expect(parsed.querySelector('[data-align="center"]')?.textContent).toBe("Centered");
    expect(parsed.querySelector('[data-align="right"]')?.textContent).toBe("Right aligned");
    expect(parsed.querySelector('[data-align="justify"]')?.textContent).toBe("Justified");
    expect(parsed.querySelector('[data-align="left"]')?.textContent).toBe("Start aligned");
    expect(parsed.querySelector('[data-align="center"]')?.getAttribute("style")).toBe(
      "text-align: center",
    );
    expect(result).not.toContain("color:");
  });

  it("keeps safe inline alignment in saved content and drops invalid values", () => {
    const result = sanitizeContentHtml(`
      <p data-align="center">Centered</p>
      <p data-align="inherit">Unaligned</p>
    `);

    expect(result).toContain('<p data-align="center" style="text-align: center">Centered</p>');
    expect(result).toContain("<p>Unaligned</p>");
  });
});

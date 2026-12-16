import { describe, expect, it } from "vitest";
import { TEMPLATES } from "@/lib/templates";
import { contrastRatio } from "@/lib/cards";

describe("template contrast", () => {
  for (const template of TEMPLATES) {
    it(`${template.id}: button text is readable`, () => {
      const ratio = contrastRatio(template.buttonText, template.buttonBg);
      if (ratio === 0) return; // gradient or non-hex colour
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });

    it(`${template.id}: primary button text is readable`, () => {
      const ratio = contrastRatio(template.primaryText, template.primaryBg);
      if (ratio === 0) return;
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  }
});

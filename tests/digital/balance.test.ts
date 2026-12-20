import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { it, expect } from "vitest";
import { STYLES, sample } from "@/digital/sim/experiment";

for (const style of STYLES) {
  it("finishes the matched " + style + " sample", () => {
    if (process.env.FLOWERS_STYLE && process.env.FLOWERS_STYLE !== style) return;
    const full = process.env.FLOWERS_MATRIX === "1";
    const target = ".data/balance/" + style + ".jsonl";
    if (full) {
      mkdirSync(".data/balance", { recursive: true });
      writeFileSync(target, "");
    }
    for (let i = 0; i < (full ? 210 : 1); i++) {
      const result = sample(i, style);
      if (full) appendFileSync(target, JSON.stringify(result) + "\n");
      expect(result.outcome, JSON.stringify(result).slice(0,600)).not.toBe("cutoff");
    }
  }, 600000);
}

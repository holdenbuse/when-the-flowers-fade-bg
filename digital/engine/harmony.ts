import type { Step } from "@/digital/engine/types";

/** Harmony a card can spend. Spends inside a branch are conditional, so a preview does not treat every branch as resolved. */
export function harmonySpendPreview(steps: Step[]): { spent: number; conditional: boolean } {
  let spent = 0;
  let conditional = false;
  const walk = (list: Step[], inside: boolean) => {
    for (const step of list) {
      if (step.op === "spend-harmony") {
        spent += step.n;
        if (inside) conditional = true;
        walk(step.then, inside);
      } else if (step.op === "if-ward" || step.op === "if-fate") {
        walk(step.then, true);
        walk(step.else ?? [], true);
      } else if (step.op === "choice") {
        for (const option of step.options) walk(option.steps, true);
      }
    }
  };
  walk(steps, false);
  return { spent, conditional };
}

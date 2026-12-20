import type { CardDef, Step } from "@/digital/engine/types";

export function effectSteps(steps: Step[]): Step[] {
  return steps.flatMap((step): Step[] => {
    if (step.op === "if-fate" || step.op === "if-ward") return [step, ...effectSteps(step.then), ...effectSteps(step.else ?? [])];
    if (step.op === "spend-harmony") return [step, ...effectSteps(step.then)];
    if (step.op === "choice") return [step, ...step.options.flatMap((choice) => effectSteps(choice.steps))];
    return [step];
  });
}

export function spellTargets(def: CardDef) {
  const steps = effectSteps(def.steps);
  const action = def.kind !== "enchant" && def.kind !== "equipment";
  return {
    enemy: action && steps.some((step) => ["damage", "mark", "consume", "convert", "echo"].includes(step.op)),
    ally: def.id === "OLD-17" || (action && steps.some((step) => "to" in step && step.to === "ally")),
    host: def.kind === "enchant",
    consumes: steps.some((step) => step.op === "consume"),
  };
}

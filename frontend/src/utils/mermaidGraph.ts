/** Minimal step shape required for dependency graph validation and Mermaid generation. */
export interface DagStepLike {
  stepNumber: number;
  title: string;
  description: string;
  durationMin: number;
  dependsOn: number[];
}

/** Flowchart layout orientation (`TD` top-down or `LR` left-to-right). */
export type DiagramDirection = 'TD' | 'LR';
/** Execution status of a step in interactive cook mode. */
export type StepCookStatus = 'done' | 'ready' | 'locked';

/**
 * Checks whether adding a dependency from `sourceStep` to `targetStep` would create a cycle.
 *
 * @param steps - Current list of recipe steps.
 * @param sourceStep - Candidate prerequisite step number.
 * @param targetStep - Step number that would depend on `sourceStep`.
 * @returns `true` if the dependency would introduce a cycle or self-loop.
 */
export function wouldCreateCycle(
  steps: DagStepLike[],
  sourceStep: number,
  targetStep: number,
): boolean {
  if (sourceStep === targetStep) return true;
  const byNumber = new Map(steps.map((s) => [s.stepNumber, s]));

  const visited = new Set<number>();
  const stack = [sourceStep];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === targetStep) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    const step = byNumber.get(current);
    if (step) {
      for (const dep of step.dependsOn) {
        stack.push(dep);
      }
    }
  }
  return false;
}

/**
 * Computes whether a step is completed, ready to start, or blocked by unfinished prerequisites.
 *
 * @param step - Recipe step to evaluate.
 * @param completedSteps - Set of step numbers already marked complete.
 * @param validStepNumbers - Set of step numbers present in the recipe.
 * @returns Current {@link StepCookStatus} for `step`.
 */
export function getStepCookStatus(
  step: DagStepLike,
  completedSteps: Set<number>,
  validStepNumbers: Set<number>,
): StepCookStatus {
  if (completedSteps.has(step.stepNumber)) return 'done';
  const deps = step.dependsOn.filter((d) => validStepNumbers.has(d));
  return deps.every((d) => completedSteps.has(d)) ? 'ready' : 'locked';
}

function escapeMermaidLabel(text: string): string {
  return text.replace(/"/g, "'").replace(/[\r\n]+/g, ' ').trim();
}

/** Configuration options for {@link stepsToMermaid}. */
export interface MermaidGenOptions {
  /** Flowchart orientation (defaults to `'TD'`). */
  direction?: DiagramDirection;
  /** When provided, styles nodes by cook checklist progress (`done` / `ready` / `locked`). */
  completedSteps?: Set<number>;
}

/**
 * Generates a Mermaid flowchart definition from structured recipe steps.
 *
 * @param steps - Ordered or unordered list of recipe steps and their dependencies.
 * @param options - Optional layout direction and completion state for cook-mode styling.
 * @returns Mermaid `flowchart` source string, or an empty string when `steps` is empty.
 */
export function stepsToMermaid(
  steps: DagStepLike[],
  options: MermaidGenOptions = {},
): string {
  if (steps.length === 0) return '';

  const { direction = 'TD', completedSteps } = options;
  const sorted = [...steps].sort((a, b) => a.stepNumber - b.stepNumber);
  const validNumbers = new Set(sorted.map((s) => s.stepNumber));
  const lines: string[] = [`flowchart ${direction}`];

  for (const step of sorted) {
    const safeTitle = escapeMermaidLabel(step.title || `${step.stepNumber}. lépés`);
    const prefix = completedSteps?.has(step.stepNumber) ? '✓ ' : '';
    const durationPart = step.durationMin > 0 ? ` · ${step.durationMin} perc` : '';
    const label = `"${prefix}${step.stepNumber}. ${safeTitle}${durationPart}"`;
    lines.push(`  S${step.stepNumber}(${label})`);
  }

  for (const step of sorted) {
    const deps = step.dependsOn.filter((d) => validNumbers.has(d) && d !== step.stepNumber);
    for (const dep of deps) {
      lines.push(`  S${dep} --> S${step.stepNumber}`);
    }
  }

  if (completedSteps) {
    lines.push('  classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px');
    lines.push('  classDef ready fill:#fef9c3,stroke:#ca8a04,color:#713f12,stroke-width:2.5px');
    lines.push('  classDef locked fill:#f1f5f9,stroke:#94a3b8,color:#475569,stroke-width:1px');

    for (const step of sorted) {
      const status = getStepCookStatus(step, completedSteps, validNumbers);
      lines.push(`  class S${step.stepNumber} ${status}`);
    }
  } else {
    lines.push('  classDef stepNode fill:#ffffff,stroke:#475569,color:#0f172a,stroke-width:1.5px');
    for (const step of sorted) {
      lines.push(`  class S${step.stepNumber} stepNode`);
    }
  }

  return lines.join('\n');
}

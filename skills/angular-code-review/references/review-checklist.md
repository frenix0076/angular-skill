# Review checklist

## Method

- Comment only on lines added or modified in the diff.
- Each comment cites a changed line and a source: a spec rule, a repository rule, or code read in this session.
- Never assert what you did not read.

## Angular scope check

- The Angular application is identified by ownership (project root in angular.json, `src/app`), not by file extension.
- Non-Angular files in the diff (Python engine, scripts, docs) are checked against the Spec only. They are never commented as out of scope.
- A diff touching several packages (Angular and Python engine) is not a defect unless the spec forbids it.

## §1 Inconsistencies (changed lines against the existing code)

- A pattern that differs from the sibling code doing the same job (naming, structure, error handling).
- Duplication of an existing helper, constant or service.
- A hard-coded value where a constants file already holds the same kind of value.
- A type contract that does not match between the engine output and the TypeScript types.
- A union or enum extended without every `switch` or mapping that reads it being updated.

## §2 Angular best practices (version from package.json)

- Standalone components, no new NgModule.
- Signals for local state, `computed()` for derived state, `effect()` only for side effects.
- `input()`, `output()` and `model()` instead of decorators in new code.
- Built-in control flow (`@if`, `@for` with `track`, `@switch`).
- `inject()` instead of constructor injection in new code.
- `ChangeDetectionStrategy.OnPush`, and code that works without zone.js.
- No subscription leak: `takeUntilDestroyed()` or the async pipe.
- No heavy logic in templates: no method that computes, filters, sorts or builds objects called from a template. Reading a signal, a `computed()` or an `input()` (for example `total()`) is correct and is never reported.
- Host bindings in the `host` property, not `@HostBinding` / `@HostListener`.
- Typed reactive forms, no `any`.
- Tests with the project runner (Vitest): test behaviour, not implementation details; reuse the existing fixtures.

Keep the repository rules from `.github/copilot-instructions.md` above these when they conflict.

## §3 Do not comment on

- What lint, Prettier or the type-check already enforce.
- Style preferences with no repository rule behind them.
- Issues that existed before the diff, and unchanged files.
- Anything missing that no spec rule, DoD line or repository rule requires.
- A diff that touches several packages.
- Existing review comments on the PR: never read them.

## §4 Finding format

**Scope rule.** A finding must be caused by an added or modified line of the diff, or by a spec rule the diff leaves unimplemented. The symptom may sit in an unchanged file (a caller broken by a new signature), the cause may not. Docs: flag only a doc that describes changed code and that the diff makes wrong.

**Evidence.** Notes from previous sessions or memory are never evidence. Verify in the code or drop the point.

**Refute before reporting.** For each finding, look for proof against it:
- the base state (`git show <base>:<file>`);
- a sibling that does the same thing on purpose;
- existing specs and fixtures the fix would break;
- the docs.
Proof found: drop the finding. For a Spec finding, the only valid counter-proof is another spec source, such as a later clarification comment. Code that is consistent with itself does not refute a spec rule.

**Calibrate.** A finding is proven when a changed line and a source contradict each other. Not proven: drop it. Not being able to check the visual result is never a reason to drop a Spec contradiction.

**Comment text.** Explain explicitly, ready to paste: what the changed line does, where the same thing already exists (every occurrence from a real grep, with its count), why it matters, and the exact change to make. Describe the changed line from the code you read, never with the spec's wording. Write it in the language of the PR. The detailed structure is in SKILL.md §6.

**Repetition findings.** Before reporting a duplicated constant, type or logic, grep the value and the shape across `src/` (specs excluded) and list all hits. A count given without that grep is an estimate and must not be reported. Check that the candidate to reuse really fits (same type, same unit, same layer: `@shared` must not depend on a feature file).

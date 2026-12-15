---
name: schema-validation
description: Effect Schema validation for generator options; use when adding or changing runtime validation, decoders, check*/validate* functions, or optionFields schemas in src/utils/types.ts.
---

# Schema Validation

Best practices for validating generator options with Effect Schema. Audience: contributors adding a generator or options here for the first time.

## Where schemas live

- `src/utils/types.ts`: `optionFields` schemas + `check*` / `decode*` / `validate*Options` functions. Helpers in `src/utils/email.ts` (`contactEmailSchema`, `NO_CONTROL_CHARS`) and `src/utils/lightningOut.ts` (`lightningOutDeveloperName`) — reuse them; don't reimplement email or DeveloperName checks.
- Public option types derive from the schemas: `Types.Mutable<OptionFields<'<name>'>>`. Never hand-write a parallel option interface.
- Runtime decoders stay separate from public types: decoders take `unknown` input; public option types stay literal and writable.
- Decode only fields whose runtime contract matches the public schema. Custom template names are validated by template lookup, not by literal schemas.

## Mutable exported lists — rebuild per call

- `Schema.Literals` snapshots its members at construction. `PROJECT_TEMPLATES` and `COMPUTE_LANGUAGES` are exported and mutable, so their schemas must be factories rebuilt on every validation call: `const projectTemplate = () => Schema.Literals(PROJECT_TEMPLATES)`. A module-level schema over a mutable export accepts removed values, rejects added ones, and prints an error listing values the validator itself rejects.
- Fixed lists (`as const` arrays like `LIGHTNING_OUT_RUNTIMES`, inline literals): module-level schema is fine.
- Test exported-list validators by mutating the export (`push`/`splice`): added value accepted, removed value rejected, error message lists current values. Restore the export afterwards (pattern: `test/utils/projectTemplates.test.ts`).

## Optionality and JavaScript callers

- `Schema.optionalKey(T)`: exact optional — key absent, or `T`. Not `T | undefined`. Default for public options.
- `Schema.optional(T)`: absent, `undefined`, or `T`. Use only where the public type allows an explicit `undefined` (e.g. FlexiPage `secondaryFields`).
- JavaScript callers pass `null` where TypeScript forbids it. Preserve historical runtime behavior without widening the public TS type: `Schema.optional(Schema.NullOr(flexipageSecondaryFields))`, and keep the generator normalizing `null` to `[]`/absent.
- Public options are writable (`Types.Mutable<...>`): fields callers mutate need `Schema.mutable` / `Schema.mutableKey` so the decoded type stays writable (e.g. `stringArray`, Lightning Out ECA fields).

## Checks and error messages

- Field constraints: `.check(Schema.isMaxLength(n))`, `Schema.isPattern(re, { message })`. Cross-field rules: `Schema.Struct({...}).check(Schema.makeFilter(v => ok ? undefined : nls.localize('Key', ...)))`.
- Messages are localized: `nls.localize('Key', args)`; add new keys in `src/i18n/i18n.ts`. List-valued messages join the live list at validation time, not at module load.
- Throwing validators: `Schema.decodeUnknownSync(...)`. When the caller needs the message instead of a throw: `Schema.decodeUnknownResult(...)` + `Result.isFailure` (return `failure.message`, e.g. `checkLightningOutEcaName`). When the message needs the offending input (count/length): decode with `{ reportInput: true }` and format via `SchemaIssue.makeFormatterStandardSchemaV1({ checkHook })` (e.g. `TooManySecondaryFields`).
- Replacing a hand-written check with a schema must preserve observable behavior: same accept/reject, same message content and field path. Any intended incompatibility is a separate, explicit decision — not cleanup.
- Match each generator's historical strictness; don't unify blindly. Example: Compute email rejects XML metacharacters (`<>&"'`), Lightning Out email does not.

## Tests

- Boundaries: maxLength `n` accepted, `n+1` rejected with the localized message.
- JavaScript-runtime inputs: explicit `null`, present-`undefined` key, missing key.
- Exported-list mutation (above).
- Run `pnpm check:effect` and the touched test files (`pnpm exec vitest run <file>`); see the verification skill.

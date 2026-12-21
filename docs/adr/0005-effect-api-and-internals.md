# Use Effect v4 with an additive API

Use Effect v4 wherever it fits, including scripts, schemas, error handling, and HTTP. Keep the existing Promise-based root API unchanged for current consumers, and add Effect-native APIs at the `@salesforce/templates/effect` (`./effect`) subpath.

Support TypeScript callers, not untyped JavaScript callers. Design API types to make invalid combinations unrepresentable; do not loosen types or add compatibility handling solely for JavaScript callers. Continue validating external data and value constraints that TypeScript types cannot guarantee.

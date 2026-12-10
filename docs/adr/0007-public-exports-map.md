# Define public package exports

The v67 `exports` map exposes the root Promise API, the final localization API at `./i18n`, and `./package.json` for tooling that locates the bundled templates. Other deep imports are private.

W-23613544 adds `./effect` with its implementation in a later minor. W-25145112 handles final synchronization and release.

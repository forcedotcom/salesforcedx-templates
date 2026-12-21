# salesforcedx-templates

[![Known Vulnerabilities](https://snyk.io/test/github/forcedotcom/salesforcedx-templates/badge.svg)](https://snyk.io/test/github/forcedotcom/salesforcedx-templates)
[![License](https://img.shields.io/npm/l/salesforcedx-templates.svg)](https://github.com/forcedotcom/salesforcedx-templates/blob/master/package.json)
[![Commitizen friendly](https://img.shields.io/badge/commitizen-friendly-brightgreen.svg)](http://commitizen.github.io/cz-cli/)

## Introduction

This repository provides:

- [@salesforce/templates](https://www.npmjs.com/package/@salesforce/templates) to support the library and [Salesforce VS Code extensions](https://github.com/forcedotcom/salesforcedx-vscode/).

### Consumer build requirements (e.g. salesforcedx-vscode)

Repos that **bundle** `@salesforce/templates` (e.g. with esbuild) and use a templates manifest must:

1. **Copy built-in templates into the bundle output** before the bundle step that runs `generateTemplatesManifest`. Resolve `@salesforce/templates/package.json` to locate the package directory, then copy from `lib/templates` inside it.
2. **Wireit / task order**: Ensure the script that populates `dist/templates` (or your equivalent) runs **before** the `vscode:bundle` (or similar) task. Otherwise the bundle step will fail with `ENOENT: no such file or directory, scandir '.../dist/templates'`.

Template paths inside the package are kept short (via placeholders in `lib/templates`) so they stay within Windows path limits used by `pack:verify`.

### Localization in v67

The `@salesforce/templates` root and `@salesforce/templates/i18n` both export `nls` and the `MessageKey` type. `nls.localize` checks the key and takes substitutions as positional arguments: `nls.localize('MissingLightningComponentTemplate', template, type)`, not an array. The root no longer exports `Localization` or `Message`; use `createNls` from `@salesforce/vscode-i18n` directly for custom message bundles.

### Effect API

`@salesforce/templates/effect` provides lazy Effect v4 APIs. `create` uses the same generator options as the root `TemplateService.create` Promise API.

```ts
import { create } from '@salesforce/templates/effect';
import * as Effect from 'effect/Effect';

const program = create('ApexClass', { template: 'DefaultApexClass', classname: 'Example', outputdir: '.' });
const { created } = await Effect.runPromise(program);
```

Effect template types are strings validated by the exported `TemplateTypeSchema`. The Promise API continues to use the numeric `TemplateType` enum.

`create` fails with `TemplateCreateError`. `validateCustomTemplate(content, path)` fails with `CustomTemplateValidationError`. Both retain the original error as `cause`.

## Getting Started

If you're interested in contributing, take a look at the [CONTRIBUTING](CONTRIBUTING.md) guide.

If you're interested in building the library locally, take a look at the development [doc](contributing/developing.md).

You can find more information about commands that the related [plugin](https://github.com/salesforcecli/plugin-templates) provides in the [commands](COMMANDS.md) doc.

## Bump DEFAULT_API_VERSION

`DEFAULT_API_VERSION` is maintained in `src/utils/constants.ts`. Please bump the value every time there is a major release.

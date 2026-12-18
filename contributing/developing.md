# Developing

## Get Started

1. Clone the repository, and `cd` into it.

```sh
git clone git@github.com:forcedotcom/salesforcedx-templates.git
```

2. Use Node.js 24 (Node.js 22 is the minimum) and [pnpm](https://pnpm.io/installation) at the version pinned in `package.json`. Run the following to build:

```
pnpm install
pnpm build
```

## Branches

- `main` is the default and release branch.
- Until the [v67 cutover](./publishing.md#v67-cutover-w-25145112), target v67 release-preparation PRs at `v67-modernization`. After cutover, target remaining modernization PRs at `main`.
- Our work happens in _topic_ branches (feature and/or bug-fix).
  - feature as well as bug-fix branches are based on `main`
    - _Topic_ branches can live in forks (external contributors) or within this repository (committers).
      \*\* When creating _topic_ branches in this repository please prefix with `<developer-name>/`.
  - branches _should_ be kept up-to-date using `rebase`
  - see below for further merge instructions

### Merging between branches

- We try to limit merge commits as much as possible.

  - They are usually only ok when done by our release automation.

- _Topic_ branches are:

  1. based on `main` and will be
  1. squash-merged into `main`.

- Hot-fix branches are an exception.
  - Instead we aim for faster cycles and a generally stable `develop` branch.

### Making Pull Requests

Take a look at [CONTRIBUTING](../CONTRIBUTING.md) doc for making and merging pull requests.

## Developing the Library

Adding a new template:

1. Add a `TemplateType` in [generatorTypes.ts](../src/utils/generatorTypes.ts). Define its option schema and derived type in the relevant module (see [simpleGeneratorOptions.ts](../src/utils/simpleGeneratorOptions.ts)), and wire the schema into [generateRequest.ts](../src/utils/generateRequest.ts).
2. Create a generator extending [`SfdxGenerator`](../src/generators/sfdxGenerator.ts) in [generators](../src/generators) folder. Take a look at [`ApexClassGenerator`](../src/generators/apexClassGenerator.ts) for an example.

- Generator class file should default export a generator class extending `SfdxGenerator`
- Generator class file should have a name same as the template type's name, except with the first letter lowercased

Consider adding a corresponding command for your new template to be invoked with the CLI in the plugin for templates [here](https://github.com/salesforcecli/plugin-templates).

## Testing

Run the following to test the library:

```sh
pnpm test
```

If you are using VS Code for development, the following launch configurations are available: "Run All Tests", "Run Current Test", "Run Current Test Without Compile". Have `"debug.javascript.usePreview": true` in your user setting enabled so you can utilize [`vscode-js-debug`](https://github.com/microsoft/vscode-js-debug) debugger. This setting is enabled by default in VS Code version 1.47.

/**
 * NOTE: This file does NOT really generate a bundle version of templates
 * templates is bundled directly in salesforcedx-vscode
 * The file is only used to detect any potential risks to esbuild.
 **/
import { pathToFileURL } from 'node:url';
import { NodeRuntime } from '@effect/platform-node';
import { Effect } from 'effect';
import { build } from 'esbuild';

const sharedConfig = {
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  outExtension: { '.js': '.mjs' },
  // Bundled CommonJS dependencies still require Node built-ins at runtime.
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
  external: [], // The allowlist of dependencies that are not bundle-able
  keepNames: true,
  plugins: [],
  supported: {
    'dynamic-import': false
  },
  logOverride: {
    'empty-import-meta': 'error',
    'unsupported-dynamic-import': 'error'
  }
};

export const buildBundle = Effect.tryPromise(() =>
  build({
    ...sharedConfig,
    entryPoints: { index: '@salesforce/templates' },
    outdir: 'dist'
  })
);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  NodeRuntime.runMain(buildBundle);
}

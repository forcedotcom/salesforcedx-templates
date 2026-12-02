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
  format: 'cjs',
  platform: 'node',
  external: [], // The allowlist of dependencies that are not bundle-able
  keepNames: true,
  plugins: [],
  supported: {
    'dynamic-import': false
  },
  logOverride: {
    'unsupported-dynamic-import': 'error'
  }
};

export const buildBundle = Effect.tryPromise(() =>
  build({
    ...sharedConfig,
    entryPoints: ['./lib/index.js'],
    outdir: 'dist'
  })
);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  NodeRuntime.runMain(buildBundle);
}

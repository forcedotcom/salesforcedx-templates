/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import * as assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'vitest';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const scripts = [
  'copy-templates.mjs',
  'build-templates.mjs',
  'scanTs.mjs',
  'verify-for-bundling.mjs',
  'esbuild.config.mjs',
  'testEsbuild.mjs'
];

for (const type of ['commonjs', 'module']) {
  describe(`internal scripts with type: ${type}`, () => {
    let root: string;

    const write = (file: string, contents: string): void => {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), contents);
    };

    const run = (script: string, cwd = root) =>
      spawnSync(process.execPath, [path.join(root, 'scripts', script)], { cwd, encoding: 'utf8' });

    beforeEach(() => {
      // Stay inside this checkout so copied scripts resolve its installed development dependencies.
      root = fs.mkdtempSync(path.join(repoRoot, '.esm-scripts-test-'));
      write(
        'package.json',
        JSON.stringify({ name: '@salesforce/templates', type, exports: { '.': { import: './lib/index.js' } } })
      );
      write('tsconfig.json', JSON.stringify({ include: ['src/**/*.ts'] }));
      write('src/example.ts', 'console.log("example");');
      write('src/templates/.hidden', 'template');
      write('lib/templates/.hidden', 'template');
      write('lib/index.js', 'console.log("bundle");');
      write(
        'lib/utils/template-placeholders.js',
        type === 'module'
          ? 'export const templatePlaceholdersSpec = [{ key: "KEY", placeholder: "_key_" }];'
          : 'exports.templatePlaceholdersSpec = [{ key: "KEY", placeholder: "_key_" }];'
      );
      fs.mkdirSync(path.join(root, 'scripts'));
      for (const script of scripts) {
        fs.copyFileSync(path.join(repoRoot, 'scripts', script), path.join(root, 'scripts', script));
      }
    });

    afterEach(() => {
      fs.rmSync(root, { recursive: true, force: true });
    });

    it('imports the copy script without running it and loads placeholders from either compiled module format', () => {
      write(
        'scripts/import-copy.mjs',
        'import { PLACEHOLDERS, copyAllTemplates } from "./copy-templates.mjs"; console.log(PLACEHOLDERS.KEY, typeof copyAllTemplates);'
      );
      const result = run('import-copy.mjs');
      assert.strictEqual(result.status, 0, result.stdout + result.stderr);
      assert.strictEqual(result.stdout, '_key_ function\n');
      assert.deepStrictEqual(fs.readdirSync(path.join(root, 'src/templates')), ['.hidden']);
    });

    it('fails npm template copying when a source directory is missing', () => {
      write(
        'scripts/copy-missing.mjs',
        `import { NodeRuntime } from '@effect/platform-node';
import { Effect, FileSystem } from 'effect';
import { copyAllTemplates } from './copy-templates.mjs';
NodeRuntime.runMain(copyAllTemplates().pipe(Effect.provide(FileSystem.layerNoop({
  exists: () => Effect.succeed(false)
}))));`
      );
      const result = run('copy-missing.mjs');
      assert.strictEqual(result.status, 1);
      assert.match(result.stdout + result.stderr, /Source directory not found/);
      assert.match(result.stdout + result.stderr, /Failed to copy @salesforce\/ui-bundle-template-base-web-app/);
      assert.doesNotMatch(result.stdout, /Templates copied successfully/);
    });

    for (const platform of [process.platform, 'win32']) {
      it(`propagates npm command failures on ${platform} with the exit code and captured output`, () => {
        write(
          'scripts/copy-failed-command.mjs',
          `import { NodeRuntime, NodeServices } from '@effect/platform-node';
import { Effect, FileSystem } from 'effect';
import { ChildProcess, ChildProcessSpawner } from 'effect/process';
import { copyAllTemplates } from './copy-templates.mjs';
Object.defineProperty(process, 'platform', { value: ${JSON.stringify(platform)} });
const program = Effect.gen(function* () {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  yield* copyAllTemplates().pipe(
    Effect.provide(FileSystem.layerNoop({
      exists: () => Effect.succeed(true),
      remove: () => Effect.void,
      makeDirectory: () => Effect.void,
      copy: () => Effect.void,
      readDirectory: () => Effect.succeed([])
    })),
    Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, {
      ...spawner,
      spawn: () => spawner.spawn(ChildProcess.make(process.execPath, [
        '-e', 'console.error("npm-test-failure"); process.exit(9);'
      ]))
    })
  );
});
NodeRuntime.runMain(program.pipe(Effect.provide(NodeServices.layer)));`
        );
        const result = run('copy-failed-command.mjs');
        assert.strictEqual(result.status, 1);
        assert.match(result.stdout + result.stderr, /npm(?: --version)? failed with exit code 9/);
        assert.match(result.stdout + result.stderr, /npm-test-failure/);
        assert.doesNotMatch(result.stdout, /Templates copied successfully/);
      });
    }

    it('copies templates and verifies matching directories', () => {
      write('src/templates/nested/config.json', '{"template":true}');
      const build = run('build-templates.mjs');
      assert.strictEqual(build.status, 0, build.stdout + build.stderr);
      const verify = run('verify-for-bundling.mjs');
      assert.strictEqual(verify.status, 0, verify.stdout + verify.stderr);
      assert.match(verify.stdout, /Comparison completed/);
      assert.strictEqual(
        fs.readFileSync(path.join(root, 'lib/templates/nested/config.json'), 'utf8'),
        '{"template":true}'
      );
    });

    it('fails template copying when the source directory is missing', () => {
      fs.rmSync(path.join(root, 'src/templates'), { recursive: true });
      const result = run('build-templates.mjs');
      assert.strictEqual(result.status, 1);
      assert.match(result.stdout + result.stderr, /src[/\\]templates/);
    });

    it('ignores differing and missing macOS metadata when verifying templates', () => {
      write('src/templates/.DS_Store', 'source metadata');
      write('lib/templates/.DS_Store', 'destination metadata');
      write('src/templates/nested/.DS_Store', 'source-only metadata');
      write('lib/templates/other/.DS_Store', 'destination-only metadata');

      const result = run('verify-for-bundling.mjs');
      assert.strictEqual(result.status, 0, result.stdout + result.stderr);
      assert.match(result.stdout, /Comparison completed/);
    });

    it('fails verification when a template is missing', () => {
      write('src/templates/missing.txt', 'missing from lib');
      const result = run('verify-for-bundling.mjs');
      assert.strictEqual(result.status, 1);
      assert.match(result.stdout, /exists only in one of the directories: missing.txt/);
    });

    it('fails verification when template contents differ', () => {
      write('lib/templates/.hidden', 'changed template');
      const result = run('verify-for-bundling.mjs');
      assert.strictEqual(result.status, 1);
      assert.match(result.stdout, /Difference found in file: .hidden/);
    });

    it('compares binary templates without UTF-8 decoding', () => {
      fs.writeFileSync(path.join(root, 'src/templates/image.bin'), Buffer.from([0x80]));
      fs.writeFileSync(path.join(root, 'lib/templates/image.bin'), Buffer.from([0x81]));
      const result = run('verify-for-bundling.mjs');
      assert.strictEqual(result.status, 1);
      assert.match(result.stdout, /Difference found in file: image.bin/);
    });

    it('scans relative to the script rather than the current directory and warns about fs.read calls', () => {
      write('src/nested/read.ts', 'fs.readFileSync("artifact.json");');
      const result = run('scanTs.mjs', path.join(root, 'lib'));
      assert.strictEqual(result.status, 0, result.stdout + result.stderr);
      assert.match(result.stderr, /Usage of "fs.readFileSync".*read.ts.*line 1/);
      assert.match(result.stdout, /Scan complete/);
    });

    it('reports when the scan finds no fs.read calls', () => {
      const result = run('scanTs.mjs');
      assert.strictEqual(result.status, 0, result.stdout + result.stderr);
      assert.match(result.stdout, /No fs.read\* usages detected/);
    });

    it('runs both esbuild entry points', () => {
      for (const script of ['esbuild.config.mjs', 'testEsbuild.mjs']) {
        const result = run(script);
        assert.strictEqual(result.status, 0, result.stdout + result.stderr);
        assert.match(fs.readFileSync(path.join(root, 'dist/index.mjs'), 'utf8'), /bundle/);
      }
    });

    it('bundles ESM exports and import.meta alongside CommonJS dependencies into runnable ESM', () => {
      write('lib/package.json', JSON.stringify({ type: 'module' }));
      write('lib/read-file.cjs', 'module.exports = require("node:fs").readFileSync;');
      write(
        'lib/index.js',
        `import readFile from './read-file.cjs';
export const bundleDirectory = import.meta.dirname;
export const readTemplate = readFile;`
      );
      write(
        'scripts/check-bundle.mjs',
        `import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundleDirectory, readTemplate } from '../dist/index.mjs';
assert.equal(bundleDirectory, fileURLToPath(new URL('../dist', import.meta.url)));
assert.equal(readTemplate, readFileSync);`
      );

      for (const script of ['esbuild.config.mjs', 'testEsbuild.mjs']) {
        const build = run(script);
        assert.strictEqual(build.status, 0, build.stdout + build.stderr);
        assert.doesNotMatch(build.stderr, /empty-import-meta/);
        const check = run('check-bundle.mjs');
        assert.strictEqual(check.status, 0, check.stdout + check.stderr);
      }
    });

    it('fails the canary when the ESM bundle cannot load', () => {
      write('lib/index.js', 'throw new Error("bundle-load-failure");');
      const result = run('testEsbuild.mjs');
      assert.strictEqual(result.status, 1);
      assert.match(result.stdout + result.stderr, /bundle-load-failure/);
    });

    it('fails the canary when the template payload differs', () => {
      write('lib/templates/.hidden', 'changed template');
      const result = run('testEsbuild.mjs');
      assert.strictEqual(result.status, 1);
      assert.match(result.stdout, /Difference found in file: .hidden/);
    });

    it('fails both esbuild entry points on build errors', () => {
      write('lib/index.js', 'import "missing-dependency-for-bundling-test";');
      for (const script of ['esbuild.config.mjs', 'testEsbuild.mjs']) {
        const result = run(script);
        assert.strictEqual(result.status, 1);
        assert.match(result.stdout + result.stderr, /Could not resolve/);
      }
    });

    it('rejects unresolved package require.resolve calls in ESM output', () => {
      write('lib/index.js', 'console.log(require.resolve("missing-dependency-for-bundling-test"));');
      const result = run('testEsbuild.mjs');
      assert.strictEqual(result.status, 1);
      assert.match(result.stdout + result.stderr, /Bundled code contains require.resolve/);
      assert.match(result.stderr, /missing-dependency-for-bundling-test/);
    });

    it('checks bundled require.resolve calls even when esbuild emits no warning', () => {
      write('lib/index.js', 'console.log(require.resolve("fs"));');
      const result = run('testEsbuild.mjs');
      assert.strictEqual(result.status, 1);
      assert.match(result.stdout + result.stderr, /Bundled code contains require.resolve/);
    });
  });
}

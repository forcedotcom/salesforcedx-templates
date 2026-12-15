/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'vitest';
import packageJson from '../package.json' with { type: 'json' };

describe('Vitest configuration', () => {
  it('type-checks before running Vitest coverage and tracks test configuration changes', () => {
    assert.match(packageJson.packageManager, /^pnpm@/);
    assert.equal(packageJson.scripts.test, 'wireit');
    assert.equal(packageJson.wireit.test.command, 'tsc -p tsconfig.test.json && vitest run --coverage');
    assert.deepEqual(packageJson.wireit.test.dependencies, ['build']);
    assert.ok(packageJson.wireit.test.files.includes('vitest.config.mjs'));
    assert.ok(packageJson.wireit.test.files.includes('tsconfig*.json'));
    assert.deepEqual(packageJson.wireit.test.output, ['coverage/**']);
  });

  it('runs the same test and build tasks for pre-push without a second build cache', () => {
    assert.deepEqual(packageJson.wireit.prepush.dependencies, ['prepush:verify-bundling']);
    assert.deepEqual(packageJson.wireit['prepush:verify-bundling'].dependencies, ['test']);
  });

  it('preserves the nyc global minimums for all four coverage metrics', async () => {
    const { resolveConfig } = await import('vitest/node');
    const { vitestConfig } = await resolveConfig({ config: path.resolve(import.meta.dirname, '../vitest.config.mjs') });

    assert.deepEqual(vitestConfig.coverage.thresholds, {
      lines: 75,
      statements: 75,
      functions: 75,
      branches: 75
    });
  });
});

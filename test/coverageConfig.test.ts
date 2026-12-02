/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import assert from 'node:assert/strict';
import packageJson from '../package.json' with { type: 'json' };
import { readFileSync } from 'node:fs';

describe('ESM coverage configuration', () => {
  it('runs Mocha with native V8 coverage after building', () => {
    assert.equal(packageJson.scripts.test, 'wireit');
    assert.match(packageJson.wireit.test.command, /^c8 .* mocha /);
    assert.deepEqual(packageJson.wireit.test.dependencies, ['build']);
    assert.ok(packageJson.wireit.test.files.includes('.nycrc'));
  });

  it('preserves the global minimums for all four coverage metrics', () => {
    const coverage = JSON.parse(readFileSync(new URL('../.nycrc', import.meta.url), 'utf8')) as Record<string, unknown>;
    assert.equal(coverage['check-coverage'], true);
    for (const metric of ['lines', 'statements', 'functions', 'branches']) {
      assert.equal(coverage[metric], 75);
    }
  });
});

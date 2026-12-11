/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import * as assert from 'node:assert';
import { describe, it } from 'vitest';
import { COMPUTE_LANGUAGES, PROJECT_TEMPLATES } from '../../src/index.js';
import { checkComputeLanguage, checkProjectTemplate } from '../../src/utils/types.js';
import { BUILT_IN_FULL_TEMPLATES } from '../../src/utils/uiBundleTemplateUtils.js';

describe('PROJECT_TEMPLATES', () => {
  it('is exported from the package entry point without duplicates', () => {
    assert.strictEqual(new Set(PROJECT_TEMPLATES).size, PROJECT_TEMPLATES.length);
  });

  it('includes every built-in full template', () => {
    const projectTemplates: readonly string[] = PROJECT_TEMPLATES;
    for (const template of BUILT_IN_FULL_TEMPLATES) {
      assert.ok(projectTemplates.includes(template), `${template} missing from PROJECT_TEMPLATES`);
    }
  });
});

describe('option validation', () => {
  it.each([
    { name: 'project template', field: 'template', options: PROJECT_TEMPLATES, check: checkProjectTemplate },
    { name: 'compute language', field: 'computeLanguage', options: COMPUTE_LANGUAGES, check: checkComputeLanguage }
  ])('uses the live $name list', ({ field, options, check }) => {
    // JavaScript consumers can mutate these TypeScript readonly tuples.
    const liveOptions = options as unknown as string[];
    const removed = options[0];
    liveOptions.splice(0, 1, 'custom');
    try {
      assert.doesNotThrow(() => check('custom'));
      assert.throws(
        () => check(removed),
        (error: Error) =>
          error.message ===
          `Expected ${liveOptions.map((option) => JSON.stringify(option)).join(' | ')}\n  at ["${field}"]`
      );
    } finally {
      liveOptions.splice(0, 1, removed);
    }
  });
});

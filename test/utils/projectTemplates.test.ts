/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import * as assert from 'node:assert';
import { describe, it } from 'vitest';
import { COMPUTE_LANGUAGES, PROJECT_TEMPLATES } from '../../src/index.js';
import { checkComputeLanguage, checkProjectTemplate } from '../../src/utils/projectOptions.js';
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
  ])('validates $name choices', ({ field, options, check }) => {
    for (const option of options) {
      assert.doesNotThrow(() => check(option));
    }
    assert.throws(() => check('unsupported'), {
      message: `Expected ${options.map((option) => JSON.stringify(option)).join(' | ')}\n  at ["${field}"]`
    });
  });

  it.each([
    { name: 'project template', options: PROJECT_TEMPLATES, check: checkProjectTemplate },
    { name: 'compute language', options: COMPUTE_LANGUAGES, check: checkComputeLanguage }
  ])('uses the current $name choices from the package export', ({ options, check }) => {
    const [original] = options;
    assert.doesNotThrow(() => check(original));
    assert.throws(() => check('custom'));

    // JavaScript consumers can mutate these runtime arrays despite their readonly TypeScript types.
    Object.assign(options, { 0: 'custom' });
    try {
      assert.doesNotThrow(() => check('custom'));
      assert.throws(() => check(original));
    } finally {
      Object.assign(options, { 0: original });
    }
  });
});

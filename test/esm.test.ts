/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const entryUrl = new URL('../lib/index.js', import.meta.url);
const constantsUrl = new URL('../lib/utils/constants.js', import.meta.url);

describe('built ESM package', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'templates-esm-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('imports in native Node and resolves built-in templates independently of cwd', () => {
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `
import assert from 'node:assert/strict';
import { CreateUtil, nls, TemplateService, TemplateType } from ${JSON.stringify(entryUrl.href)};
import { dirnameTemplatesDefault } from ${JSON.stringify(constantsUrl.href)};

assert.equal(dirnameTemplatesDefault, ${JSON.stringify(fileURLToPath(new URL('../lib/templates', import.meta.url)))});
assert.equal(nls.localize('MissingApexClassTemplate', 'Example'), 'Template Example not available for Apex classes.');
assert.ok(CreateUtil.getCommandTemplatesForFiletype(/\\.cls$/, 'apexclass').includes('DefaultApexClass'));
await new TemplateService().create(TemplateType.ApexClass, {
  template: 'DefaultApexClass',
  classname: 'EsmClass',
  outputdir: '.'
});
`
      ],
      { cwd: root, env: { ...process.env, ESBUILD_PLATFORM: 'node' } }
    );

    assert.match(readFileSync(path.join(root, 'EsmClass.cls'), 'utf8'), /public with sharing class EsmClass/);
    assert.match(readFileSync(path.join(root, 'EsmClass.cls-meta.xml'), 'utf8'), /<ApexClass/);
  });

  it('does not select a filesystem template directory for web builds', () => {
    const output = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `import { dirnameTemplatesDefault } from ${JSON.stringify(constantsUrl.href)};
console.log(dirnameTemplatesDefault);`
      ],
      { cwd: root, env: { ...process.env, ESBUILD_PLATFORM: 'web' }, encoding: 'utf8' }
    );

    assert.equal(output.trim(), 'undefined');
  });
});

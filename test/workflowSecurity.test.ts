/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';
import packageJson from '../package.json' with { type: 'json' };

const repoRoot = path.resolve(import.meta.dirname, '..');
// Salesforce CLI shared workflows/actions intentionally follow main; other external refs stay pinned.
const allowedUses =
  /^(?:\.\/\S+|salesforcecli\/github-workflows\/[^\s@]+@main|[^\s@]+@[a-f\d]{40}|docker:\/\/\S+@sha256:[a-f\d]{64})$/;
// Only repository workflows, never the workflows shipped inside generated templates.
const workflows = execFileSync('git', ['ls-files', '-z', '.github/workflows/*.yml', '.github/workflows/*.yaml'], {
  cwd: repoRoot,
  encoding: 'utf8'
})
  .split('\0')
  .filter(Boolean);

describe('workflow security', () => {
  it.each([
    'salesforcecli/github-workflows/.github/workflows/unitTestsLinux.yml@main',
    'salesforcecli/github-workflows/.github/actions/retry@main'
  ])('allows the Salesforce CLI shared workflow exception: %s', (action) => {
    assert.match(action, allowedUses);
  });

  it.each([
    'salesforcecli-other/github-workflows/.github/actions/retry@main',
    'salesforce/github-workflows/.github/actions/retry@main',
    'salesforcecli/github-workflows-other/.github/actions/retry@main',
    'other/salesforcecli/github-workflows/.github/actions/retry@main',
    'salesforcecli/github-workflows/.github/actions/retry@develop',
    'actions/checkout@v4'
  ])('rejects unpinned refs outside the exact exception: %s', (action) => {
    assert.doesNotMatch(action, allowedUses);
  });

  it('includes workflows in Wireit test fingerprints so workflow-only edits rerun these tests', () => {
    assert.ok(packageJson.wireit.test.files.includes('.github/workflows/**'));
    assert.ok(packageJson.wireit['prepush:test'].files.includes('.github/workflows/**'));
    assert.ok(workflows.length > 0);
  });

  it.each(workflows)('%s pins external uses except Salesforce CLI and explicitly names secrets', (workflow) => {
    const content = readFileSync(path.join(repoRoot, workflow), 'utf8');
    // Workflows use block mappings; allow quoted keys and values, plus trailing comments.
    const uses = [...content.matchAll(/^\s*(?:-\s*)?["']?uses["']?\s*:\s*(.+)$/gm)];
    for (const [, value] of uses) {
      const action = value
        .replace(/\s+#.*$/, '')
        .replace(/^["']|["']$/g, '')
        .trim();
      assert.match(action, allowedUses, `${workflow}: unpinned uses: ${value}`);
    }
    assert.doesNotMatch(content, /^\s*["']?secrets["']?\s*:\s*["']?inherit\b/gm);
  });
});

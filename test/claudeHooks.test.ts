/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'vitest';

const repoRoot = path.resolve(import.meta.dirname, '..');
const settings = JSON.parse(readFileSync(path.join(repoRoot, '.claude/settings.json'), 'utf8')) as {
  hooks: Record<string, { matcher?: string; hooks: { command: string; timeout?: number }[] }[]>;
};

describe('Claude no-verify hook', () => {
  it('registers only the Bash safeguard that blocks --no-verify', () => {
    assert.deepEqual(Object.keys(settings.hooks), ['PreToolUse']);
    assert.equal(settings.hooks.PreToolUse[0].matcher, 'Bash');
    assert.match(settings.hooks.PreToolUse[0].hooks[0].command, /block-no-verify\.sh$/);
    assert.ok(existsSync(path.join(repoRoot, '.claude/hooks/block-no-verify.sh')));
  });

  it('does not register edit or stop verification hooks', () => {
    assert.equal(settings.hooks.PostToolUse, undefined);
    assert.equal(settings.hooks.Stop, undefined);
    assert.equal(existsSync(path.join(repoRoot, '.claude/hooks/mark-edit.sh')), false);
    assert.equal(existsSync(path.join(repoRoot, '.claude/hooks/verify-on-edit.sh')), false);
    assert.equal(existsSync(path.join(repoRoot, '.claude/hooks/verify-stop.sh')), false);
  });
});

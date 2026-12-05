/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DYNAMIC_GIT_REASON, NO_VERIFY_REASON, noVerifyDenial } from '../scripts/ai-safeguards.js';

describe('AI Git safeguards', () => {
  it('imports the named ESM exports and OpenCode adapter in native Node', () => {
    const result = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `import assert from 'node:assert/strict';
import { noVerifyDenial, NO_VERIFY_REASON, DYNAMIC_GIT_REASON } from ${JSON.stringify(new URL('../scripts/ai-safeguards.js', import.meta.url).href)};
import { GitSafeguards } from ${JSON.stringify(new URL('../.opencode/plugins/git-safeguards.mjs', import.meta.url).href)};
assert.equal(noVerifyDenial('git push --no-verify'), NO_VERIFY_REASON);
assert.equal(noVerifyDenial('git push $ARGS'), DYNAMIC_GIT_REASON);
assert.equal(noVerifyDenial('git push'), undefined);
const hooks = await GitSafeguards();
for (const tool of ['bash', 'shell']) {
  await assert.rejects(hooks['tool.execute.before']({ tool }, { args: { command: 'git push --no-verify' } }), { message: NO_VERIFY_REASON });
  await hooks['tool.execute.before']({ tool }, { args: { command: 'git push' } });
}`
      ],
      { encoding: 'utf8' }
    );
    expect(result.error).to.equal(undefined);
    expect(result.status, result.stderr).to.equal(0);
    expect(result.stdout).to.equal('');
  });

  it.each([{ tool_input: { command: 'git commit --no-verify' } }, { command: 'git push --no-verify' }])(
    'denies blocked CLI input: %j',
    (input) => {
      const result = spawnSync(
        process.execPath,
        [fileURLToPath(new URL('../scripts/block-no-verify-cli.js', import.meta.url))],
        { input: JSON.stringify(input), encoding: 'utf8' }
      );
      expect(result.error).to.equal(undefined);
      expect(result.status, result.stderr).to.equal(0);
      expect(JSON.parse(result.stdout)).to.deep.equal({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: NO_VERIFY_REASON
        }
      });
    }
  );

  it.each(['git commit -m "verified"', 'git push', 'echo git push --no-verify', ''])(
    'allows safe CLI input: %s',
    (command) => {
      const result = spawnSync(
        process.execPath,
        [fileURLToPath(new URL('../scripts/block-no-verify-cli.js', import.meta.url))],
        { input: JSON.stringify({ tool_input: { command } }), encoding: 'utf8' }
      );
      expect(result.error).to.equal(undefined);
      expect(result.status, result.stderr).to.equal(0);
      expect(result.stdout).to.equal('');
    }
  );

  it('blocks commit and push with --no-verify', () => {
    expect(noVerifyDenial('git commit --no-verify')).to.equal(NO_VERIFY_REASON);
    expect(noVerifyDenial('git push origin feature --no-verify')).to.equal(NO_VERIFY_REASON);
    expect(noVerifyDenial('git -C /tmp/repo commit --no-verify')).to.equal(NO_VERIFY_REASON);
  });

  it('blocks escaped and quote-concatenated forms', () => {
    expect(noVerifyDenial('git commit --no\\\n-verify')).to.equal(NO_VERIFY_REASON);
    expect(noVerifyDenial('git commit --no-veri\\fy')).to.equal(NO_VERIFY_REASON);
    expect(noVerifyDenial('git commit --no-veri""fy')).to.equal(NO_VERIFY_REASON);
  });

  it('blocks known wrappers and nested shells', () => {
    expect(noVerifyDenial('command git push --no-verify')).to.equal(NO_VERIFY_REASON);
    expect(noVerifyDenial('env FOO=bar git commit --no-verify')).to.equal(NO_VERIFY_REASON);
    expect(noVerifyDenial("bash -lc 'git push --no-verify'")).to.equal(NO_VERIFY_REASON);
    expect(noVerifyDenial("eval 'git commit --no-verify'")).to.equal(NO_VERIFY_REASON);
  });

  it('blocks dynamically assembled Git commands', () => {
    expect(noVerifyDenial('x=; git comm${x}it --no-verify')).to.equal(DYNAMIC_GIT_REASON);
    expect(noVerifyDenial('g=git; $g push --no-verify')).to.equal(DYNAMIC_GIT_REASON);
  });

  it('allows safe and unrelated commands', () => {
    expect(noVerifyDenial('git commit -m "verified"')).to.equal(undefined);
    expect(noVerifyDenial('git status --no-verify')).to.equal(undefined);
    expect(noVerifyDenial('echo git push --no-verify')).to.equal(undefined);
    expect(noVerifyDenial("git commit -m 'cost $5 `literal`'")).to.equal(undefined);
  });
});

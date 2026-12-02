/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';

const require = createRequire(import.meta.url);
const packageJson = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
  wireit: { compile: { command: string } };
};

describe('compile', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'templates-compile-'));
    fs.writeFileSync(
      path.join(root, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { incremental: true, outDir: 'lib', types: [] }, include: ['index.ts'] })
    );
    fs.writeFileSync(path.join(root, 'index.ts'), 'export const value = 1;');
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('recreates missing JavaScript even when incremental build metadata remains', () => {
    const compile = (): void => {
      execFileSync(
        process.execPath,
        [require.resolve('typescript/bin/tsc'), ...packageJson.wireit.compile.command.split(' ').slice(1)],
        { cwd: root }
      );
    };
    const output = path.join(root, 'lib', 'index.js');
    compile();
    const expected = fs.readFileSync(output, 'utf8');
    fs.unlinkSync(output);

    compile();

    assert.equal(fs.readFileSync(output, 'utf8'), expected);
  });
});

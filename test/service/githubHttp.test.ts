/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { describe, expect, it } from 'vitest';
import { execFile } from 'node:child_process';
import * as path from 'node:path';
import { promisify } from 'node:util';

describe('GitHub HTTP integration', () => {
  it('streams through HTTPS proxies, validates metadata, preserves cache/force, and bounds retries', async () => {
    // Environment proxy resolution, trusted TLS roots, and HOME must not leak into other tests.
    await expect(
      promisify(execFile)(
        process.execPath,
        ['--require', 'ts-node/register', path.resolve('test/fixtures/githubHttp/verify.cjs')],
        {
          env: { ...process.env, NODE_EXTRA_CA_CERTS: path.resolve('test/fixtures/githubHttp/cert.pem') },
          timeout: 60_000
        }
      )
    ).resolves.toMatchObject({ stdout: '' });
  }, 65_000);
});

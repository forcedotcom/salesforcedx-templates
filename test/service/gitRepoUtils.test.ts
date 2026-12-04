/*
 * Copyright (c) 2024, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DIR,
  getRepoInfo,
  getStoragePathForCustomTemplates,
  loadCustomTemplatesGitRepo
} from '../../src/service/gitRepoUtils.js';
import { nls } from '../../src/i18n/index.js';
import fs from 'fs';
import * as os from 'node:os';
import path from 'path';
import { rejects } from 'node:assert/strict';

vi.mock('node:os', { spy: true });

describe('DIR', () => {
  it('should return DIR', () => {
    const homedir = '/Users/johndoe';
    vi.mocked(os.homedir).mockReturnValue(homedir);
    const sfdxStateFolder = '.sfdx';
    const dir = DIR();
    expect(dir).to.eql(path.join(homedir, sfdxStateFolder));
  });
});

describe('loadCustomTemplatesGitRepo URL validation', () => {
  afterEach(() => vi.restoreAllMocks());

  for (const pathname of [
    '/',
    '/owner',
    '//repo',
    '/owner/',
    '/owner//tree/main',
    '//repo/tree/main',
    '/owner/repo/',
    '/owner/repo/tree',
    '/owner/repo/tree/',
    '/owner/repo/blob/main',
    '/owner/repo//main'
  ]) {
    it(`rejects invalid repository path ${pathname} before cache access`, async () => {
      const repoUri = new URL(`https://github.com${pathname}`);
      const existsStub = vi.spyOn(fs, 'existsSync').mockReturnValue(true);
      const error = { message: nls.localize('customTemplatesInvalidRepoUrl', repoUri.href), _tag: 'GithubRepoError' };
      await rejects(getRepoInfo(repoUri), error);
      for (const force of [false, true]) {
        await rejects(loadCustomTemplatesGitRepo(repoUri, force, fs), error);
      }
      expect(existsStub).not.toHaveBeenCalled();
    });
  }

  for (const [pathname, branch, filePath] of [
    ['/owner/repo/tree/main', 'main', undefined],
    ['/owner/repo/tree/main/', 'main', undefined],
    ['/owner/repo/tree/main/templates', 'main', 'templates'],
    ['/owner/repo/tree/feature%2Fone/my%20templates/', 'feature%2Fone', 'my%20templates/'],
    ['/owner/repo/tree/main/templates//', 'main', 'templates//']
  ]) {
    it(`parses ${pathname} without fetching metadata`, async () => {
      expect(await getRepoInfo(new URL(`https://github.com${pathname}`))).to.deep.equal({
        username: 'owner',
        name: 'repo',
        branch,
        filePath
      });
    });
  }

  for (const href of [
    'http://github.com/owner/repo',
    'http://example.com/owner/repo',
    'https://example.com/owner/repo'
  ]) {
    for (const force of [false, true]) {
      it(`rejects ${href} before checking cache (force=${force})`, async () => {
        const repoUri = new URL(href);
        const existsStub = vi.spyOn(fs, 'existsSync').mockReturnValue(true);
        const message =
          repoUri.protocol === 'http:'
            ? nls.localize('customTemplatesShouldUseHttpsProtocol', '"http:"')
            : nls.localize('customTemplatesSupportsGitHubOnly', repoUri.href);

        await rejects(loadCustomTemplatesGitRepo(repoUri, force, fs), { message, _tag: 'GithubRepoError' });
        expect(existsStub).not.toHaveBeenCalled();
      });
    }
  }

  it('accepts an HTTPS GitHub URL and preserves the cache path', async () => {
    const repoUri = new URL('https://github.com/owner/repo/tree/main/templates');
    const existsStub = vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    const cachePath = getStoragePathForCustomTemplates(repoUri);

    expect(await loadCustomTemplatesGitRepo(repoUri, false, fs)).to.equal(cachePath);
    expect(existsStub).toHaveBeenCalledExactlyOnceWith(cachePath);
  });
});

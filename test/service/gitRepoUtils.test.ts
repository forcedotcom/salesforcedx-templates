/*
 * Copyright (c) 2024, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { type SinonStub, stub, restore } from 'sinon';
import { expect } from 'chai';
import { DIR, getStoragePathForCustomTemplates, loadCustomTemplatesGitRepo } from '../../src/service/gitRepoUtils';
import { nls } from '../../src/i18n';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { rejects } from 'node:assert/strict';

describe('DIR', () => {
  let homedirStub: SinonStub;
  beforeEach(() => {
    homedirStub = stub(os, 'homedir');
  });
  afterEach(() => {
    homedirStub.restore();
  });
  it('should return DIR', () => {
    const homedir = '/Users/johndoe';
    homedirStub.returns(homedir);
    const sfdxStateFolder = '.sfdx';
    const dir = DIR();
    expect(dir).to.eql(path.join(homedir, sfdxStateFolder));
  });
});

describe('loadCustomTemplatesGitRepo URL validation', () => {
  afterEach(() => restore());

  for (const href of [
    'http://github.com/owner/repo',
    'http://example.com/owner/repo',
    'https://example.com/owner/repo'
  ]) {
    for (const force of [false, true]) {
      it(`rejects ${href} before checking cache (force=${force})`, async () => {
        const repoUri = new URL(href);
        const existsStub = stub(fs, 'existsSync').returns(true);
        const message =
          repoUri.protocol === 'http:'
            ? nls.localize('customTemplatesShouldUseHttpsProtocol', '"http:"')
            : nls.localize('customTemplatesSupportsGitHubOnly', repoUri.href);

        await rejects(loadCustomTemplatesGitRepo(repoUri, force, fs), { message, _tag: 'GithubRepoError' });
        expect(existsStub.called).to.equal(false);
      });
    }
  }

  it('accepts an HTTPS GitHub URL and preserves the cache path', async () => {
    const repoUri = new URL('https://github.com/owner/repo/tree/main/templates');
    const existsStub = stub(fs, 'existsSync').returns(true);
    const cachePath = getStoragePathForCustomTemplates(repoUri);

    expect(await loadCustomTemplatesGitRepo(repoUri, false, fs)).to.equal(cachePath);
    expect(existsStub.calledOnceWithExactly(cachePath)).to.equal(true);
  });
});

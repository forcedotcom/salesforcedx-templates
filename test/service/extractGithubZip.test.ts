/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { afterEach, beforeEach, describe, it } from 'vitest';
import * as NodeFileSystem from '@effect/platform-node/NodeFileSystem';
import * as Effect from 'effect/Effect';
import * as Zip from 'effect/encoding/Zip';
import * as Stream from 'effect/Stream';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { extractGithubZip } from '../../src/service/extractGithubZip.js';

const zip = (...entries: Zip.ContentEntry[]) =>
  Stream.make(...entries).pipe(Stream.pipeThroughChannel(Zip.encode()), Stream.runCollect, Effect.runPromise);

const extract = (bytes: Uint8Array[], destination: string, subtree?: string) =>
  extractGithubZip(Stream.fromIterable(bytes), destination, subtree).pipe(
    Effect.provide(NodeFileSystem.layer),
    Effect.runPromise
  );

describe('extractGithubZip', () => {
  let root: string;
  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'templates-zip-'));
  });
  afterEach(async () => fs.rm(root, { recursive: true, force: true }));

  it('extracts root, directories, Store/Deflate binary entries, and only the requested subtree', async () => {
    const binary = Uint8Array.from({ length: 256 }, (_, index) => index);
    const bytes = await zip(
      Zip.directory('repo-main'),
      Zip.file('repo-main/README', 'root', { method: 'Store' }),
      Zip.directory('repo-main/templates'),
      Zip.file('repo-main/templates/nested/data.bin', binary),
      Zip.file('repo-main/templates/same.txt', 'wanted'),
      Zip.file('repo-main/other/same.txt', 'unwanted')
    );
    await extract(bytes, path.join(root, 'all'));
    assert.equal(await fs.readFile(path.join(root, 'all/README'), 'utf8'), 'root');
    assert.deepEqual(await fs.readFile(path.join(root, 'all/templates/nested/data.bin')), Buffer.from(binary));
    await extract(bytes, path.join(root, 'selected'), 'templates');
    assert.equal(await fs.readFile(path.join(root, 'selected/same.txt'), 'utf8'), 'wanted');
    assert.deepEqual((await fs.readdir(path.join(root, 'selected'))).sort(), ['nested', 'same.txt']);
  });

  [
    '../escape',
    '/absolute',
    'repo-main/../escape',
    'repo-main/a/../../escape',
    'repo-main/C:/escape',
    'repo-main/a\\escape',
    'repo-main//empty',
    'repo-main/./dot',
    'repo-main/a\0escape'
  ].forEach((invalid) => {
    it(`rejects archive path ${JSON.stringify(invalid)}, even outside the selected subtree`, async () => {
      // Replace equal-length names after encoding so the encoder cannot reject the fixture first.
      const safe = 'x'.repeat(Buffer.byteLength(invalid));
      const encoded = Buffer.concat(await zip(Zip.file(safe, 'bad', { method: 'Store' })));
      const bytes = Buffer.from(encoded.toString('latin1').split(safe).join(invalid), 'latin1');
      await assert.rejects(extract([bytes], root, 'templates'));
      assert.deepEqual(await fs.readdir(root), []);
    });
  });

  it('rejects an invalid requested subtree', async () => {
    await assert.rejects(extract(await zip(Zip.file('repo-main/file', 'ok')), root, '../templates'));
  });

  it('uses undefined for the archive root and rejects an empty selected subtree', async () => {
    const bytes = await zip(Zip.file('repo-main/file', 'root'));
    await extract(bytes, root, undefined);
    assert.equal(await fs.readFile(path.join(root, 'file'), 'utf8'), 'root');
    await assert.rejects(extract(bytes, path.join(root, 'empty'), ''), { _tag: 'SchemaError' });
  });

  [
    ['templates/', 'templates'],
    ['my%20templates', 'my templates'],
    ['my%20templates/', 'my templates']
  ].forEach(([subtree, directory]) => {
    it(`normalizes URL subtree ${subtree} before matching archive paths`, async () => {
      await extract(await zip(Zip.file(`repo-main/${directory}/file`, 'selected')), root, subtree);
      assert.equal(await fs.readFile(path.join(root, 'file'), 'utf8'), 'selected');
    });
  });

  ['%2e%2e%2ftemplates', 'templates/%2e%2e%2fescape', '%2ftemplates', 'templates//', '%', '%E0%A4'].forEach(
    (subtree) => {
      it(`rejects unsafe or malformed URL subtree ${subtree} with a typed schema error`, async () => {
        await assert.rejects(extract(await zip(Zip.file('repo-main/templates/file', 'bad')), root, subtree), {
          _tag: 'SchemaError'
        });
        assert.deepEqual(await fs.readdir(root), []);
      });
    }
  );

  ['directory', 'dangling file', 'destination'].forEach((kind) => {
    it(`refuses an existing ${kind} symbolic link`, async () => {
      const outside = path.join(root, 'outside');
      const destination = path.join(root, 'destination');
      await fs.mkdir(outside);
      await fs.mkdir(destination);
      const link = kind === 'destination' ? path.join(root, 'link') : path.join(destination, 'nested');
      await fs.symlink(kind === 'dangling file' ? path.join(outside, 'missing') : outside, link);
      const name = kind === 'dangling file' ? 'repo-main/nested' : 'repo-main/nested/file';
      await assert.rejects(extract(await zip(Zip.file(name, 'bad')), kind === 'destination' ? link : destination));
      assert.deepEqual(await fs.readdir(outside), []);
    });
  });

  it('trusts caller-owned ancestor aliases, including system temporary directory aliases', async () => {
    const target = path.join(root, 'target');
    await fs.mkdir(target);
    await fs.symlink(target, path.join(root, 'alias'));
    await extract(await zip(Zip.file('repo-main/README', 'ok')), path.join(root, 'alias/child'));
    assert.equal(await fs.readFile(path.join(target, 'child/README'), 'utf8'), 'ok');
  });

  it('does not restore Unix executable modes or symlinks from central-directory metadata', async () => {
    await extract([await fs.readFile(path.resolve('test/fixtures/githubZip/unix.zip'))], root);
    assert.equal((await fs.stat(path.join(root, 'run.sh'))).mode & 0o111, 0);
    assert.equal((await fs.lstat(path.join(root, 'link'))).isSymbolicLink(), false);
    assert.equal(await fs.readFile(path.join(root, 'link'), 'utf8'), 'run.sh');
  });
});

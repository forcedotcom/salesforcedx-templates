/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import * as Arr from 'effect/Array';
import * as Effect from 'effect/Effect';
import * as Zip from 'effect/encoding/Zip';
import * as FileSystem from 'effect/FileSystem';
import type * as HttpClientError from 'effect/http/HttpClientError';
import * as Predicate from 'effect/Predicate';
import * as Schema from 'effect/Schema';
import * as Stream from 'effect/Stream';
import * as path from 'node:path';

// Local-header decoding does not restore Unix modes or symlinks: link targets become ordinary files.
const archivePath = Schema.String.check(
  Schema.makeFilter(
    (value) =>
      (!value.includes('\\') &&
        !value.includes('\0') &&
        !value.includes(':') &&
        !value.startsWith('/') &&
        value
          .replace(/\/$/, '')
          .split('/')
          .every((part) => part.length > 0 && part !== '.' && part !== '..')) ||
      'Expected a relative ZIP path without empty, dot, parent, drive, or backslash components'
  )
);

class ZipPathError extends Schema.TaggedError<ZipPathError>()('ZipPathError', { message: Schema.String }) {}

export const extractGithubZip = Effect.fn('GithubZip.extract')(function* (
  bytes: Stream.Stream<Uint8Array, HttpClientError.HttpClientError>,
  destination: string,
  subtree?: string
) {
  const fs = yield* FileSystem.FileSystem;
  const selected = Predicate.isUndefined(subtree)
    ? undefined
    : yield* Schema.decodeUnknownEffect(Schema.StringFromUriComponent)(subtree).pipe(
        // Remove one trailing separator, but leave repeated separators invalid.
        Effect.map((value) => value.replace(/([^/])\/$/, '$1')),
        Effect.flatMap(Schema.decodeUnknownEffect(archivePath))
      );
  yield* bytes.pipe(
    Stream.pipeThroughChannel(Zip.decode()),
    Stream.runForEach((entry) =>
      Effect.gen(function* () {
        const validated = yield* Schema.decodeUnknownEffect(archivePath)(entry.header.path);
        const relative = validated.replace(/\/$/, '').split('/').slice(1).join('/');
        if (Predicate.isNotUndefined(selected) && !relative.startsWith(`${selected}/`)) {
          yield* entry.body.pipe(Stream.runDrain);
          return;
        }
        const output = Predicate.isUndefined(selected) ? relative : relative.slice(selected.length + 1);
        if (output === '') {
          yield* entry.body.pipe(Stream.runDrain);
          return;
        }
        const target = path.resolve(destination, output);
        const directory = entry.header.type === 'Directory' ? target : path.dirname(target);
        // Trust caller-owned ancestors (macOS /var is a system symlink), but refuse
        // symlinks at the destination itself and anywhere inside the extracted tree.
        // Not race-proof against concurrent local mutation.
        const components = output.split('/');
        yield* Effect.forEach(
          Arr.range(0, components.length),
          (index) => {
            const component = path.join(destination, ...components.slice(0, index));
            return fs.lstat(component).pipe(
              Effect.filterOrFail(
                (info) => info.type !== 'SymbolicLink',
                () => new ZipPathError({ message: `Refusing existing symbolic link: ${component}` })
              ),
              Effect.asVoid,
              Effect.catchReason('PlatformError', 'NotFound', () => Effect.void)
            );
          },
          { discard: true }
        );
        yield* fs.makeDirectory(directory, { recursive: true });
        if (entry.header.type === 'Directory') {
          yield* entry.body.pipe(Stream.runDrain);
        } else {
          yield* entry.body.pipe(Stream.run(fs.sink(target)));
        }
      })
    )
  );
});

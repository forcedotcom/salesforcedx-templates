#!/usr/bin/env node
import { cp } from 'node:fs/promises';
import path from 'node:path';
import { NodeFileSystem, NodeRuntime } from '@effect/platform-node';
import { Effect, FileSystem, PathFilter } from 'effect';

const currDir = process.cwd();
const libDir = path.join(currDir, 'lib');
const libTemplatesDir = path.join(libDir, 'templates');
const srcTemplatesDir = path.join(currDir, 'src', 'templates');

NodeRuntime.runMain(
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    if ((yield* fs.exists(srcTemplatesDir)) && (yield* fs.exists(libTemplatesDir))) {
      const metadata = yield* fs.glob(PathFilter.select('**/.DS_Store', { dot: true }), { root: libTemplatesDir });
      for (const file of metadata) {
        yield* fs.remove(path.join(libTemplatesDir, file), { force: true });
      }
    }
    yield* Effect.tryPromise(() =>
      cp(srcTemplatesDir, libTemplatesDir, {
        force: true,
        recursive: true,
        verbatimSymlinks: true,
        filter: (source) => path.basename(source) !== '.DS_Store'
      })
    );
  }).pipe(Effect.provide(NodeFileSystem.layer))
);

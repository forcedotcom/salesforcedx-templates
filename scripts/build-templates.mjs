#!/usr/bin/env node
import path from 'node:path';
import { NodeFileSystem, NodeRuntime } from '@effect/platform-node';
import { Effect, FileSystem } from 'effect';

const currDir = process.cwd();
const libDir = path.join(currDir, 'lib');
const libTemplatesDir = path.join(libDir, 'templates');
const srcTemplatesDir = path.join(currDir, 'src', 'templates');

NodeRuntime.runMain(
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    yield* fs.copy(srcTemplatesDir, libTemplatesDir, { overwrite: true });
  }).pipe(Effect.provide(NodeFileSystem.layer))
);

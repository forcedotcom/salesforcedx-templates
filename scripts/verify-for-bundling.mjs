import path from 'node:path';
import { NodeFileSystem, NodeRuntime } from '@effect/platform-node';
import { Effect, FileSystem } from 'effect';

const compareDirectories = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const dir1 = path.resolve('lib/templates');
  const dir2 = path.resolve('src/templates');

  const getAllFiles = Effect.fnUntraced(function* (dir) {
    const files = yield* Effect.forEach(yield* fs.readDirectory(dir), (file) =>
      Effect.gen(function* () {
        const fullPath = path.join(dir, file);
        return (yield* fs.stat(fullPath)).type === 'Directory' ? yield* getAllFiles(fullPath) : [fullPath];
      })
    );
    return files.flat();
  });

  const dir1Files = (yield* getAllFiles(dir1)).map((file) => path.relative(dir1, file));
  const dir2Files = (yield* getAllFiles(dir2)).map((file) => path.relative(dir2, file));
  let result = true;

  for (const file of new Set([...dir1Files, ...dir2Files])) {
    const filePath1 = path.join(dir1, file);
    const filePath2 = path.join(dir2, file);
    if ((yield* fs.exists(filePath1)) && (yield* fs.exists(filePath2))) {
      if ((yield* fs.readFileString(filePath1)) !== (yield* fs.readFileString(filePath2))) {
        console.log(`Difference found in file: ${file}`);
      }
    } else {
      console.log(`File or directory exists only in one of the directories: ${file}`);
      result = false;
    }
  }

  console.log('Comparison completed.');
  if (!result) {
    return yield* Effect.fail(new Error('Template directories contain different files.'));
  }
});

NodeRuntime.runMain(compareDirectories.pipe(Effect.provide(NodeFileSystem.layer)));

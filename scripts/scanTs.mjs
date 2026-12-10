import path from 'node:path';
import { NodeFileSystem, NodeRuntime } from '@effect/platform-node';
import { Effect, FileSystem } from 'effect';
import { Project, SyntaxKind } from 'ts-morph';

const SRC_DIR = path.join(import.meta.dirname, '..', 'src');

const scan = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const project = yield* Effect.try(
    () =>
      new Project({
        tsConfigFilePath: path.join(import.meta.dirname, '..', 'tsconfig.json')
      })
  );
  let detected = false;

  const scanDirectory = Effect.fnUntraced(function* (dir) {
    for (const file of yield* fs.readDirectory(dir)) {
      const fullPath = path.join(dir, file);
      const stat = yield* fs.stat(fullPath);
      if (stat.type === 'Directory') {
        yield* scanDirectory(fullPath);
      } else if (fullPath.endsWith('.ts')) {
        yield* Effect.try(() => analyzeFile(fullPath));
      }
    }
  });

  // This function will detect all the usages of fs.read* and send warnings with the location of the usage
  const analyzeFile = (filePath) => {
    const srcFile = project.addSourceFileAtPath(filePath);
    const funcCalls = srcFile.getDescendantsOfKind(SyntaxKind.CallExpression);

    funcCalls.forEach((callExpression) => {
      const exp = callExpression.getExpression();
      if (exp.getText().startsWith('fs.read')) {
        detected = true;
        console.warn(
          `Warning: Usage of "${exp.getText()}" in file "${filePath}" at line ${callExpression.getStartLineNumber()}.\n`
        );
      }
    });
  };

  yield* scanDirectory(SRC_DIR);

  if (detected) {
    console.log('The warnings above do not mean the usages are wrong.');
    console.log(`Avoid reading local artifacts with "fs.read*" since esbuild cannot bundle the artifacts together.`);
    console.log('Consider using import instead or reach out to IDEx Foundations team');
  } else {
    console.log('No fs.read* usages detected.');
  }

  console.log('Scan complete');
});

NodeRuntime.runMain(scan.pipe(Effect.provide(NodeFileSystem.layer)));

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { NodeFileSystem, NodeRuntime } from '@effect/platform-node';
import { Effect, FileSystem } from 'effect';
import { buildBundle } from './esbuild.config.mjs';
import { verifyForBundling } from './verify-for-bundling.mjs';

const testBundle = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const { warnings } = yield* buildBundle;
  if (warnings.some((warning) => warning.id === 'require-resolve-not-external')) {
    return yield* Effect.fail(
      new Error('A dependency that has to be externalized in esbuild process is found. Please resolve it!')
    );
  }

  // Additionally, check the bundled output for problematic require.resolve patterns
  const bundlePath = path.join(process.cwd(), 'dist', 'index.mjs');
  if (!(yield* fs.exists(bundlePath))) {
    return yield* Effect.fail(new Error('dist/index.mjs not found after bundling'));
  }

  const bundledCode = yield* fs.readFileString(bundlePath);

  // Look for require.resolve calls to npm packages (not relative/absolute paths)
  // Pattern matches: require.resolve("package-name") or require.resolve("@scope/package/subpath")
  // Excludes: require.resolve("./relative") or require.resolve("../relative") or require.resolve("/absolute")
  const requireResolvePattern = /require\.resolve\s*\(\s*['"]((?!\.\/|\.\.\/|\/)[@\w\-\/\.]+)['"]\s*\)/g;

  const foundIssues = [];
  const lines = bundledCode.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const matches = [...line.matchAll(requireResolvePattern)];

    for (const match of matches) {
      const packageName = match[1];

      foundIssues.push({
        package: packageName,
        line: i + 1,
        code: line.trim()
      });
    }
  }

  if (foundIssues.length > 0) {
    console.error('\nError: Bundled code contains require.resolve() calls to npm packages!');
    console.error('These will fail at runtime when bundled in VSCode extension:\n');
    foundIssues.forEach((issue) => {
      console.error(`  Line ${issue.line}: ${issue.package}`);
      console.error(`    ${issue.code}`);
    });
    console.error('\nSolution: Either externalize these packages in esbuild.config.mjs');
    console.error('or use local file paths instead of require.resolve().');
    return yield* Effect.fail(new Error('Bundled code contains require.resolve() calls to npm packages.'));
  }

  yield* verifyForBundling;
  yield* Effect.tryPromise(() => import(pathToFileURL(bundlePath).href));
});

NodeRuntime.runMain(testBundle.pipe(Effect.provide(NodeFileSystem.layer)));

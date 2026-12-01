#!/usr/bin/env node
/*
 * Copies npm-based templates into src/templates/ (uiBundles and project).
 * Run as part of build: pnpm build:copy-templates
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NodeRuntime, NodeServices } from '@effect/platform-node';
import { Effect, FileSystem, Stream } from 'effect';
import { ChildProcess } from 'effect/process';

/** Single source: shared with src/utils/uiBundleTemplateUtils.ts. */
import { templatePlaceholdersSpec as TEMPLATE_PLACEHOLDERS_SPEC } from '../lib/utils/template-placeholders.js';

/**
 * Renames a directory to a placeholder name if it exists. Keeps template paths short for Windows.
 * @returns {string|undefined} The placeholder path if renamed, otherwise undefined.
 */
const renameDirToPlaceholder = Effect.fnUntraced(function* (parentDir, dirName, toPath) {
  const fs = yield* FileSystem.FileSystem;
  const fullPath = path.join(parentDir, dirName);
  if ((yield* fs.exists(fullPath)) && (yield* fs.stat(fullPath)).type === 'Directory') {
    const placeholderPath = path.join(parentDir, toPath);
    yield* fs.rename(fullPath, placeholderPath);
    return placeholderPath;
  }
});

/** Optional renames keyed by parent placeholder; from dir comes from config. */
const PROJECT_OPTIONAL_RENAMES = [
  {
    parent: '_w_',
    getFrom: (config) => config.appFolderInNpm,
    to: '_a_'
  },
  {
    parent: '_s_',
    getFrom: (config) => config.appSiteFolderInNpm,
    to: '_a1_'
  }
];

const currDir = process.cwd();
const templatesRoot = path.join(currDir, 'src', 'templates');

const TEMPLATES = [
  // Web application templates
  {
    packageName: '@salesforce/ui-bundle-template-base-web-app',
    getSourceDir: (packageDir) => path.join(packageDir, 'dist'),
    destSubpath: 'uiBundles/webappbasic'
  },
  {
    packageName: '@salesforce/ui-bundle-template-base-react-app',
    getSourceDir: (packageDir) =>
      path.join(packageDir, 'src', 'force-app', 'main', 'default', 'uiBundles', 'base-react-app'),
    destSubpath: 'uiBundles/reactbasic'
  },
  {
    packageName: '@salesforce/ui-bundle-template-base-angular-app',
    getSourceDir: (packageDir) =>
      path.join(packageDir, 'src', 'force-app', 'main', 'default', 'uiBundles', 'base-angular-app'),
    destSubpath: 'uiBundles/angularbasic'
  },
  {
    packageName: '@salesforce/ui-bundle-template-base-vue-app',
    getSourceDir: (packageDir) =>
      path.join(packageDir, 'src', 'force-app', 'main', 'default', 'uiBundles', 'base-vue-app'),
    destSubpath: 'uiBundles/vuebasic'
  },
  // Project templates (reactinternalapp, reactexternalapp)
  {
    packageName: '@salesforce/ui-bundle-template-app-react-template-b2e',
    getSourceDir: (packageDir) => path.join(packageDir, 'dist'),
    destSubpath: 'project/reactinternalapp',
    appFolderInNpm: 'reactinternalapp'
  },
  {
    packageName: '@salesforce/ui-bundle-template-app-react-template-b2x',
    getSourceDir: (packageDir) => path.join(packageDir, 'dist'),
    destSubpath: 'project/reactexternalapp',
    appFolderInNpm: 'reactexternalapp'
  },
  // Angular project templates
  {
    packageName: '@salesforce/ui-bundle-template-app-angular-template-b2x',
    getSourceDir: (packageDir) => path.join(packageDir, 'dist'),
    destSubpath: 'project/angularextapp',
    appFolderInNpm: 'angularextapp'
  },
  {
    packageName: '@salesforce/ui-bundle-template-app-angular-template-b2e',
    getSourceDir: (packageDir) => path.join(packageDir, 'dist'),
    destSubpath: 'project/angularintapp',
    appFolderInNpm: 'angularintapp'
  },
  // Vue project templates
  {
    packageName: '@salesforce/ui-bundle-template-app-vue-template-b2e',
    getSourceDir: (packageDir) => path.join(packageDir, 'dist'),
    destSubpath: 'project/vueinternalapp',
    appFolderInNpm: 'vueinternalapp'
  },
  {
    packageName: '@salesforce/ui-bundle-template-app-vue-template-b2x',
    getSourceDir: (packageDir) => path.join(packageDir, 'dist'),
    destSubpath: 'project/vueexternalapp',
    appFolderInNpm: 'vueexternalapp'
  }
];

const copyTemplate = Effect.fn('copyTemplate')(
  function* (config) {
    const fs = yield* FileSystem.FileSystem;
    const packageJsonPath = yield* Effect.try(() =>
      fileURLToPath(import.meta.resolve(`${config.packageName}/package.json`))
    );
    const packageDir = path.dirname(packageJsonPath);
    const sourceDir = config.getSourceDir(packageDir);

    if (!(yield* fs.exists(sourceDir))) {
      return yield* Effect.fail(new Error(`Source directory not found: ${sourceDir}`));
    }

    const destDir = path.join(templatesRoot, config.destSubpath);

    yield* fs.remove(destDir, { recursive: true, force: true });
    yield* fs.makeDirectory(destDir, { recursive: true });
    yield* fs.copy(sourceDir, destDir, { overwrite: true });

    // Remove build/test artifacts that may exist in source packages
    const artifactDirs = [
      'node_modules',
      'build',
      'dist',
      'e2e',
      'playwright-report',
      'test-results',
      'coverage',
      '.nyc_output'
    ];
    const artifactFiles = ['package-lock.json', 'tsconfig.tsbuildinfo'];
    for (const dir of artifactDirs) {
      const dirPath = path.join(destDir, dir);
      yield* fs.remove(dirPath, { recursive: true, force: true });
    }
    for (const file of artifactFiles) {
      const filePath = path.join(destDir, file);
      yield* fs.remove(filePath, { force: true });
    }

    // Shorten paths per template-placeholders.ts; placeholders replaced at generation in uiBundleTemplateUtils.
    // Missing dirs are skipped; no failure.
    if (config.destSubpath.startsWith('project/')) {
      const paths = { dest: destDir };

      // Candidate parent paths for a step. subpath may be a string or an array
      // of alternatives (e.g. React keeps features under src/, Angular under src/app/).
      function getParentPaths(step) {
        const base = paths[step.parent];
        if (!base) return [];
        if (!step.subpath) return [base];
        const subpaths = Array.isArray(step.subpath) ? step.subpath : [step.subpath];
        return subpaths.map((sp) => path.join(base, sp));
      }

      // Rename dirInNpm to a placeholder under the first candidate parent that
      // contains it. Returns { newPath, parentPath, toPath } or undefined.
      const renameStep = Effect.fnUntraced(function* (step) {
        const toPath = step.toPath ?? step.placeholder;
        for (const parentPath of getParentPaths(step)) {
          const newPath = yield* renameDirToPlaceholder(parentPath, step.dirInNpm, toPath);
          if (newPath) return { newPath, parentPath, toPath };
        }
      });

      for (const step of TEMPLATE_PLACEHOLDERS_SPEC) {
        const result = yield* renameStep(step);
        if (!result) continue;
        const { newPath, parentPath, toPath } = result;
        if (!toPath.includes(path.sep)) {
          paths[step.placeholder] = newPath;
        }
        if (step.removeEmptySibling) {
          const emptyDir = path.join(parentPath, step.removeEmptySibling);
          yield* fs.remove(emptyDir, { recursive: true, force: true });
        }
      }

      for (const step of PROJECT_OPTIONAL_RENAMES) {
        const fromDir = step.getFrom(config);
        if (!fromDir) continue;
        const parentPath = paths[step.parent];
        if (parentPath) {
          const newPath = yield* renameDirToPlaceholder(parentPath, fromDir, step.to);
          if (newPath) {
            paths[step.to] = newPath;
          }
        }
      }

      // Path-shortening steps under _a_ (features, global-search, etc.); _a_ is set by optional renames above.
      for (const step of TEMPLATE_PLACEHOLDERS_SPEC) {
        const result = yield* renameStep(step);
        if (!result) continue;
        const { newPath, toPath } = result;
        if (!toPath.includes(path.sep)) {
          paths[step.placeholder] = newPath;
        }
      }
    }

    console.log(`Copied ${config.packageName} to src/templates/${config.destSubpath}`);
  },
  (effect, config) =>
    effect.pipe(Effect.mapError((cause) => new Error(`Failed to copy ${config.packageName}`, { cause })))
);

export const copyAllTemplates = Effect.fn('copyAllTemplates')(function* () {
  console.log('Copying templates from npm packages...');
  for (const config of TEMPLATES) {
    yield* copyTemplate(config);
  }
  yield* generateUiBundleLockFiles(templatesRoot);
  console.log('Templates copied successfully.');
});

// Node 22 bundles npm 10.9.8. That arborist crashes in #loadPeerSet
// (`Cannot read properties of null (reading 'edgesOut')`) while resolving
// vitest's optional peer set: https://github.com/npm/cli/issues/9787
// Node 24 bundles npm 11.19.0, which writes a lockfile npm 10 can `npm ci`.
const NPM_LOCKFILE = '11.19.0';

const runCommand = Effect.fn('runCommand')(function* (command) {
  const child = yield* command;
  const output = yield* Stream.mkString(Stream.decodeText(child.all));
  const exitCode = yield* child.exitCode;
  if (exitCode !== 0) {
    return yield* Effect.fail(new Error(`${command.command} failed with exit code ${exitCode}:\n${output}`));
  }
  return output;
}, Effect.scoped);

const lockfileInstallCommand = Effect.gen(function* () {
  const version = (yield* runCommand(
    process.platform === 'win32'
      ? ChildProcess.make('npm --version', { shell: true })
      : ChildProcess.make('npm', ['--version'])
  )).trim();
  const major = Number(version.split('.')[0]);
  const install = ['install', '--package-lock-only', '--ignore-scripts'];
  return major >= 11
    ? { command: 'npm', args: install }
    : { command: 'npx', args: ['--yes', `npm@${NPM_LOCKFILE}`, ...install] };
});

/**
 * Generate package-lock.json for uibundle directories that contain a package.json.
 * These directories are under uiBundles/ (standalone templates) or _w_/ (placeholder
 * for uiBundles in project templates). The lock file ships with the template so that
 * `npm ci` works out of the box when users scaffold a new bundle.
 */
const generateUiBundleLockFiles = Effect.fn('generateUiBundleLockFiles')(function* (templatesDir) {
  const uiBundleDirs = yield* findUiBundlePackageJsonDirs(templatesDir);
  const { command, args } = yield* lockfileInstallCommand;
  for (const dir of uiBundleDirs) {
    const rel = path.relative(currDir, dir);
    console.log(`Generating package-lock.json in ${rel}`);
    yield* runCommand(
      process.platform === 'win32'
        ? ChildProcess.make([command, ...args].join(' '), { cwd: dir, shell: true })
        : ChildProcess.make(command, args, { cwd: dir })
    ).pipe(Effect.mapError((cause) => new Error(`Failed to generate package-lock.json in ${rel}`, { cause })));
  }
});

/**
 * Walk the templates directory and collect every directory that:
 *  1. Contains a package.json, AND
 *  2. Lives under a path segment named "uiBundles" or "_w_" (the build-time placeholder).
 */
const findUiBundlePackageJsonDirs = Effect.fnUntraced(function* (dir) {
  const fs = yield* FileSystem.FileSystem;
  const results = [];

  const walk = Effect.fnUntraced(function* (current, insideUiBundles) {
    const entries = yield* fs.readDirectory(current);

    const hasPackageJson =
      entries.includes('package.json') && (yield* fs.stat(path.join(current, 'package.json'))).type === 'File';
    if (insideUiBundles && hasPackageJson) {
      results.push(current);
      return; // no need to descend further
    }

    for (const entry of entries) {
      const fullPath = path.join(current, entry);
      if ((yield* fs.lstat(fullPath)).type !== 'Directory') continue;
      const isUiBundleSegment = entry === 'uiBundles' || entry === '_w_';
      yield* walk(fullPath, insideUiBundles || isUiBundleSegment);
    }
  });

  yield* walk(dir, false);
  return results;
});

/** Derived from template-placeholders.ts + optional _a_/_a1_; matches uiBundleTemplateUtils PLACEHOLDER_KEYS. */
export const PLACEHOLDERS = Object.fromEntries([
  ...TEMPLATE_PLACEHOLDERS_SPEC.map((e) => [e.key, e.placeholder]),
  ['APP_PLACEHOLDER', '_a_'],
  ['APP_SUFFIX_PLACEHOLDER', '_a1_']
]);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  NodeRuntime.runMain(copyAllTemplates().pipe(Effect.provide(NodeServices.layer)));
}

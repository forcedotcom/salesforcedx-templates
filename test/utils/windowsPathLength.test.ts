/*
 * Copyright (c) 2019, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import * as assert from 'node:assert';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, it } from 'vitest';
import { WINDOWS_MAX_ALLOWABLE_PATH_LENGTH } from '../../src/utils/uiBundleTemplateUtils.js';

/**
 * Path prefix for template paths as seen by pack:verify in the CLI (tmp/sf).
 * pack:verify measures paths under node_modules, e.g. node_modules/@salesforce/templates/lib/...
 */
const PACKAGE_TEMPLATES_PREFIX = 'node_modules/@salesforce/templates/lib/templates/';

function* walkFiles(dir: string, relativeTo: string): Generator<string> {
  if (!fs.existsSync(dir)) {
    return;
  }
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(relativeTo, full);
    if (entry.isDirectory()) {
      yield* walkFiles(full, relativeTo);
    } else {
      yield path.posix.normalize(rel.split(path.sep).join(path.posix.sep));
    }
  }
}

function getTemplateRoot(): string {
  const fromCwd = process.cwd();
  const libProject = path.join(fromCwd, 'lib', 'templates', 'project');
  const srcProject = path.join(fromCwd, 'src', 'templates', 'project');
  if (fs.existsSync(libProject)) {
    return path.join(fromCwd, 'lib', 'templates');
  }
  if (fs.existsSync(srcProject)) {
    return path.join(fromCwd, 'src', 'templates');
  }
  return '';
}

describe('Windows path length (pack:verify)', () => {
  it('all template files stay within Windows max allowable path length', (context) => {
    const templatesRoot = getTemplateRoot();
    if (!templatesRoot) {
      context.skip();
      return;
    }

    const longPaths: { length: number; path: string }[] = [];

    for (const rel of walkFiles(templatesRoot, templatesRoot)) {
      const packagePath = PACKAGE_TEMPLATES_PREFIX + rel;
      if (packagePath.length >= WINDOWS_MAX_ALLOWABLE_PATH_LENGTH) {
        longPaths.push({ length: packagePath.length, path: packagePath });
      }
    }

    assert.strictEqual(
      longPaths.length,
      0,
      `Paths exceed Windows max allowable length (${WINDOWS_MAX_ALLOWABLE_PATH_LENGTH}). Run "pnpm build:copy-templates" so placeholders shorten paths. Long paths:\n${longPaths
        .sort((a, b) => b.length - a.length)
        .map((p) => `  ${p.length} - ${p.path}`)
        .join('\n')}`
    );
  });
});

/*
 * Copyright (c) 2019, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { escape as escapeRegExp } from 'effect/RegExp';
import { compile, escapeXML, render, resolveInclude } from 'ejs';
import * as nodeFs from 'fs';
import * as path from 'path';

import { templatePlaceholdersSpec } from './template-placeholders.js';

/**
 * Trim trailing whitespace from a filename segment and warn when it differs.
 * Upstream packages occasionally ship files whose names end with a space
 * (e.g. "lds-guide-graphql.md "), which produces invalid OPC Part URIs
 * when vsce builds the .vsix.
 */
function sanitizeSegment(name: string): string {
  const trimmed = name.trimEnd();
  if (trimmed !== name) {
    console.warn(`[uiBundleTemplateUtils] Sanitised filename: "${name}" → "${trimmed}"`);
  }
  return trimmed;
}

/**
 * Recursively copy a directory tree from src to dest, trimming trailing
 * whitespace from every path segment so that upstream filenames with stray
 * spaces never leak into the output.
 *
 * This is a drop-in replacement for `fs.cpSync(src, dest, { recursive: true })`
 * that is resilient to the "trailing-space filename" issue seen in
 * `@salesforce/templates`.
 */
export function copyTreeSanitized(src: string, dest: string): void {
  const stat = nodeFs.statSync(src);
  if (stat.isFile()) {
    nodeFs.mkdirSync(path.dirname(dest), { recursive: true });
    nodeFs.copyFileSync(src, dest);
    return;
  }
  if (!stat.isDirectory()) {
    return;
  }
  nodeFs.mkdirSync(dest, { recursive: true });
  for (const entry of nodeFs.readdirSync(src, { withFileTypes: true })) {
    const sanitized = sanitizeSegment(entry.name);
    const srcChild = path.join(src, entry.name);
    const destChild = path.join(dest, sanitized);
    if (entry.isDirectory()) {
      copyTreeSanitized(srcChild, destChild);
    } else if (entry.isFile()) {
      nodeFs.copyFileSync(srcChild, destChild);
    }
  }
}

/** File extensions that should be processed as EJS templates */
export const EJS_EXTENSIONS = new Set([
  '.json',
  '.js',
  '.ts',
  '.jsx',
  '.tsx',
  '.md',
  '.txt',
  '.xml',
  '.html',
  '.yml',
  '.yaml',
  '.env',
  '.cfg',
  '.config.js',
  '.config.ts'
]);

/** Templates that have a full folder under src/templates/project/ (populated at build time from npm) */
export const BUILT_IN_FULL_TEMPLATES = new Set([
  'reactinternalapp',
  'reactexternalapp',
  'angularinternalapp',
  'angularexternalapp',
  'vueinternalapp',
  'vueexternalapp'
]);

/**
 * Default app/site names embedded in each full template; all are renamed to the project name.
 * Order matters: replace longer (suffix) first to avoid partial replacements.
 */
export const FULL_TEMPLATE_DEFAULT_NAMES: Record<string, { base: string; withSuffix: string }> = {
  reactinternalapp: {
    base: 'reactinternalapp',
    withSuffix: 'reactinternalapp1'
  },
  reactexternalapp: {
    base: 'reactexternalapp',
    withSuffix: 'reactexternalapp1'
  },
  angularinternalapp: {
    base: 'angularintapp',
    withSuffix: 'angularintapp1'
  },
  angularexternalapp: {
    base: 'angularextapp',
    withSuffix: 'angularextapp1'
  },
  vueinternalapp: {
    base: 'vueinternalapp',
    withSuffix: 'vueinternalapp1'
  },
  vueexternalapp: {
    base: 'vueexternalapp',
    withSuffix: 'vueexternalapp1'
  }
};

/** Directories to skip when walking a full template dir (e.g. node_modules) */
export const FULL_TEMPLATE_SKIP_DIRS = new Set(['node_modules', '.git']);

/**
 * Max path length for package paths allowed by `sf pack:verify` on Windows.
 * Matches the "supported allowable path length" from ensureWindowsPathLengths in
 * salesforcecli/cli (plugin-release-management): 259 - supportedBaseWindowsPath.length
 * with --windows-username-buffer 34 (e.g. supported username length 34 → base path 102 → 157).
 * Paths with length >= this value fail pack:verify.
 */
export const WINDOWS_MAX_ALLOWABLE_PATH_LENGTH = 157;

type PlaceholderReplacementCtx = {
  defaultpackagedir: string;
  projectnameAlphanumeric: string;
};

function resolveReplacement(replacement: string, ctx: PlaceholderReplacementCtx): string {
  switch (replacement) {
    case 'defaultpackagedir':
      return ctx.defaultpackagedir;
    case 'projectname':
      return ctx.projectnameAlphanumeric;
    case 'projectname1':
      return `${ctx.projectnameAlphanumeric}1`;
    default:
      return replacement;
  }
}

/**
 * Returns a string containing only alphanumeric characters [A-Za-z0-9].
 * Used for folder and file names under uiBundles, which must be alphanumeric.
 */
export function toAlphanumericForPath(name: string): string {
  return name.replace(/[^A-Za-z0-9]/g, '');
}

/**
 * For sfdc_cms__site content.json files, the urlName must be lowercase.
 * Name replacements preserve casing from the project name, so we need to
 * post-process the JSON to enforce this constraint.
 */
export function ensureLowercaseUrlName(content: string, destPath: string): string {
  if (path.basename(destPath) !== 'content.json' || !destPath.includes(`sfdc_cms__site${path.sep}`)) {
    return content;
  }
  try {
    const parsed = JSON.parse(content);
    if (typeof parsed.urlName === 'string') {
      const lower = parsed.urlName.toLowerCase();
      if (lower !== parsed.urlName) {
        parsed.urlName = lower;
        return `${JSON.stringify(parsed, null, 2)}\n`;
      }
    }
  } catch {
    // not valid JSON, return as-is
  }
  return content;
}

/** Heuristic: treat as text if no null byte in the first chunk and decodable as UTF-8 */
export function isLikelyText(filename: string, buffer: Buffer): boolean {
  const ext = path.extname(filename).toLowerCase();
  const binaryExts = new Set([
    '.png',
    '.jpg',
    '.jpeg',
    '.gif',
    '.ico',
    '.svg',
    '.woff',
    '.woff2',
    '.ttf',
    '.eot',
    '.pdf',
    '.zip'
  ]);
  if (binaryExts.has(ext)) {
    return false;
  }
  const chunk = buffer.slice(0, 1024);
  if (chunk.includes(0)) {
    return false;
  }
  try {
    chunk.toString('utf8');
    return true;
  } catch {
    return false;
  }
}

type GenerateBuiltInFullTemplateOptions = {
  templateDir: string;
  projectDir: string;
  defaultpackagedir: string;
  ns: string;
  loginurl: string;
  apiversion: string;
  fs: typeof nodeFs;
  isBuiltInTemplate: (source: string) => boolean;
  validateTemplate: (source: string, content: string) => void;
  writeFile: (destination: string, content: string | Uint8Array) => Promise<void>;
};

/** Render and copy a full-project UI Payload, expanding placeholders in paths and text. */
export async function generateBuiltInFullTemplate(
  template: string,
  projectname: string,
  options: GenerateBuiltInFullTemplateOptions
): Promise<void> {
  const {
    templateDir,
    projectDir,
    defaultpackagedir,
    ns,
    loginurl,
    apiversion,
    fs,
    isBuiltInTemplate,
    validateTemplate,
    writeFile
  } = options;

  const templateVars = {
    projectname,
    defaultpackagedir,
    namespace: ns,
    ns,
    loginurl,
    apiversion,
    name: projectname,
    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- An empty USER uses Demo too.
    company: `${process.env.USER || 'Demo'} company`
  };

  const defaultNames = FULL_TEMPLATE_DEFAULT_NAMES[template];
  const projectnameAlphanumeric = toAlphanumericForPath(projectname);
  const replacementCtx: PlaceholderReplacementCtx = {
    defaultpackagedir,
    projectnameAlphanumeric
  };
  const replacements = {
    // Match the suffixed template name before its base name.
    ...(defaultNames && {
      [defaultNames.withSuffix]: `${projectnameAlphanumeric}1`,
      [defaultNames.base]: projectnameAlphanumeric
    }),
    ...Object.fromEntries(
      templatePlaceholdersSpec.map(({ placeholder, replacement }) => [
        placeholder,
        resolveReplacement(replacement, replacementCtx)
      ])
    )
  };
  const replacementPattern = new RegExp(Object.keys(replacements).map(escapeRegExp).join('|'), 'g');
  // Replace in one pass so an inserted name cannot match another replacement.
  const applyReplacements = (content: string): string =>
    content.replace(replacementPattern, (name) => replacements[name]);

  const renderTemplate = (sourcePath: string, content: string, locals: Record<string, unknown>): string => {
    const templateContent = content.replace(/^\uFEFF/, '');
    if (!isBuiltInTemplate(sourcePath)) {
      return render(templateContent, locals);
    }

    // Use EJS's client function to supply includes without its default Node filesystem loader.
    const renderWithIncludes = compile(templateContent, { client: true, filename: sourcePath });
    return renderWithIncludes(locals, escapeXML, (include, data) => {
      const includePath = resolveInclude(include, sourcePath);
      const includeContent = fs.readFileSync(includePath, 'utf8');
      validateTemplate(includePath, includeContent);
      return renderTemplate(includePath, includeContent, { ...locals, ...data });
    });
  };

  const renderOrKeepRaw = (sourcePath: string, content: string): string => {
    validateTemplate(sourcePath, content);
    try {
      return renderTemplate(sourcePath, content, templateVars);
    } catch {
      return content;
    }
  };

  const walk = async (sourceDir: string, destDir: string): Promise<void> => {
    for (const entry of await fs.promises.readdir(sourceDir, { withFileTypes: true })) {
      const safeName = sanitizeSegment(entry.name);
      const sourcePath = path.join(sourceDir, entry.name);
      const destPath = path.join(destDir, applyReplacements(safeName));

      if (entry.isDirectory()) {
        if (!FULL_TEMPLATE_SKIP_DIRS.has(safeName)) {
          await fs.promises.mkdir(destPath, { recursive: true });
          await walk(sourcePath, destPath);
        }
      } else if (entry.isFile()) {
        const content = await fs.promises.readFile(sourcePath);
        const isEjs = EJS_EXTENSIONS.has(path.extname(safeName));
        if (!isEjs && !isLikelyText(entry.name, content)) {
          await writeFile(destPath, content);
          continue;
        }
        const raw = content.toString('utf8');
        const text = isEjs ? renderOrKeepRaw(sourcePath, raw) : raw;
        await writeFile(destPath, ensureLowercaseUrlName(applyReplacements(text), destPath));
      }
    }
  };

  if (fs.existsSync(templateDir)) {
    await walk(templateDir, projectDir);
  }

  // npm renames .gitignore → .npmignore on install, so template packages
  // lose their .gitignore. Use the standard project gitignore template
  // (stored without the dot, so npm leaves it alone).
  const gitignoreDest = path.join(projectDir, '.gitignore');
  if (!fs.existsSync(gitignoreDest)) {
    const gitignoreSrc = path.join(templateDir, '..', 'gitignore');
    if (fs.existsSync(gitignoreSrc)) {
      const content = await fs.promises.readFile(gitignoreSrc, 'utf8');
      await writeFile(gitignoreDest, content);
    }
  }
}

/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import type { BaseGenerator } from '../generators/baseGenerator.js';
import type { ComputeAppOptions, ProjectOptions, TemplateOptions } from './types.js';
import type * as nodeFs from 'fs';
import * as path from 'path';
import { CreateUtil } from './createUtil.js';
import { COMPUTE_LANGUAGES, type ComputeLanguage } from './projectTemplates.js';

const GITIGNORE = 'gitignore';
const COMPUTE_APPS_DIR = 'computeApps';
// The longest app name the deprecated `sf compute generate` accepted.
const MAX_STANDALONE_APP_NAME_LENGTH = 80;

// Deliberately simple: one @, no whitespace, and no characters that are special in XML
const CONTACT_EMAIL_PATTERN = /^[^\s@<>&"']+@[^\s@<>&"']+\.[^\s@<>&"']+$/;

// Source Deploy/Retrieve only reads the .forceignore at the project root, so these build and dependency
// folders are added there (node_modules/ is already in the shared template)
const COMPUTE_FORCEIGNORE_HEADER = '# Compute app build output and dependencies';
const COMPUTE_FORCEIGNORE_PATTERNS = ['.tap/', '.git/', '__pycache__/', 'target/', 'vendor/'];

type ComputeAppTarget = { kind: 'project'; sourceDir: string } | { kind: 'standalone'; outputDir: string };

export function validateComputeAppOptions(
  appname: string,
  { computeLanguage, computeContactEmail }: Pick<ProjectOptions, 'computeLanguage' | 'computeContactEmail'>,
  kind: ComputeAppTarget['kind']
): void {
  // The app name is used in file paths, XML, and source code.
  CreateUtil.checkInputs(appname);
  if (kind === 'standalone' && appname.length > MAX_STANDALONE_APP_NAME_LENGTH) {
    throw new Error(`The app name is ${appname.length} characters. Use ${MAX_STANDALONE_APP_NAME_LENGTH} or fewer.`);
  }

  if (kind === 'project' && !computeLanguage) {
    throw new Error(`The compute template requires computeLanguage. Must be one of: ${COMPUTE_LANGUAGES.join(', ')}.`);
  }
  if (!computeLanguage || !COMPUTE_LANGUAGES.includes(computeLanguage)) {
    throw new Error(
      `Invalid computeLanguage value: '${String(computeLanguage)}'. Must be one of: ${COMPUTE_LANGUAGES.join(', ')}.`
    );
  }
  if (computeContactEmail !== undefined && !CONTACT_EMAIL_PATTERN.test(computeContactEmail)) {
    throw new Error(`Invalid computeContactEmail value: '${computeContactEmail}'. Must be an email address.`);
  }
}

/**
 * What the compute helpers need from the generator that calls them: its own render, templatePath and
 * destinationPath (so the custom-template fallback and EJS handling stay the generator's), plus the file system,
 * which is passed in because it is protected on BaseGenerator. Build it with toComputeAppHost.
 */
type ComputeAppHost = Pick<BaseGenerator<TemplateOptions>, 'render' | 'templatePath' | 'destinationPath'> & {
  fs: typeof nodeFs;
};

/** Builds the host the compute helpers take from a generator, so every caller passes the same set of members. */
export function toComputeAppHost(
  generator: Pick<ComputeAppHost, 'render' | 'templatePath' | 'destinationPath'>,
  fs: typeof nodeFs
): ComputeAppHost {
  return {
    fs,
    render: generator.render.bind(generator),
    templatePath: generator.templatePath.bind(generator),
    destinationPath: generator.destinationPath.bind(generator)
  };
}

/** Resolves and checks placement without writing, so project scaffolding can safely run before the app is written. */
export function prepareComputeApp(
  host: ComputeAppHost,
  {
    appname,
    computeLanguage,
    computeContactEmail
  }: Pick<ComputeAppOptions, 'appname' | 'computeLanguage' | 'computeContactEmail'>,
  target: ComputeAppTarget
): { appDir: string; write: () => Promise<void> } {
  const appDir =
    target.kind === 'project'
      ? host.destinationPath(target.sourceDir, COMPUTE_APPS_DIR, appname)
      : host.destinationPath(target.outputDir, appname);
  const computeAppsDir = path.dirname(appDir);

  // External Client App files are siblings of computeApps, not of the app itself.
  if (computeContactEmail !== undefined && path.basename(computeAppsDir) !== COMPUTE_APPS_DIR) {
    throw new Error(
      `The External Client App files are placed next to the '${COMPUTE_APPS_DIR}' folder, but the app would be created in ${computeAppsDir}. Use an output directory named '${COMPUTE_APPS_DIR}', or leave out the contact email.`
    );
  }

  // Adding an app to an existing project must not overwrite the developer's code.
  if (target.kind === 'standalone' && host.fs.existsSync(appDir) && host.fs.readdirSync(appDir).length > 0) {
    throw new Error(`The compute app '${appname}' already exists at ${appDir}. Choose a different name.`);
  }

  const externalClientAppDir = path.dirname(computeAppsDir);
  return {
    appDir,
    write: async () => {
      await writeComputeApp(host, appname, computeLanguage, appDir);
      if (computeContactEmail !== undefined) {
        await writeComputeExternalClientApp(host, appname, computeContactEmail, externalClientAppDir);
      }
    }
  };
}

/** Lists files under root as sorted paths relative to root, descending into subdirectories. */
function listFilesRecursively(fs: typeof nodeFs, root: string, relativeDir = ''): string[] {
  return fs
    .readdirSync(path.join(root, relativeDir), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const relativePath = path.join(relativeDir, entry.name);
      return entry.isDirectory() ? listFilesRecursively(fs, root, relativePath) : [relativePath];
    });
}

/**
 * Generates the starter compute app in appDir: its metadata file plus the files for the chosen language.
 * Files are rendered from compute/<language>/ under the project templates (bundled snapshots, see
 * compute/SOURCE.md).
 */
async function writeComputeApp(
  host: ComputeAppHost,
  appname: string,
  language: ComputeLanguage,
  appDir: string
): Promise<void> {
  const data = { appname };

  await host.render(
    host.templatePath('compute', 'computeApp-meta.xml'),
    path.join(appDir, `${appname}.computeApp-meta.xml`),
    data
  );

  const languageRoot = host.templatePath('compute', language);
  for (const relativePath of listFilesRecursively(host.fs, languageRoot)) {
    // npm drops .gitignore files when publishing, so the template is stored without the dot
    const out = relativePath === GITIGNORE ? `.${GITIGNORE}` : relativePath;
    const destination = path.join(appDir, out);
    await host.render(path.join(languageRoot, relativePath), destination, data);
    // bin/ holds helper scripts that are run directly (./bin/invoke.sh), so keep them executable
    if (relativePath.split(path.sep)[0] === 'bin') {
      await host.fs.promises.chmod(destination, 0o755);
    }
  }
}

/**
 * Generates the four External Client App metadata files that AppLink callouts need, under sourceDir (the
 * folder that holds computeApps/). The app, its OAuth settings and its policies are all named after the
 * compute app, which is how the app's api-spec.yaml refers to it (x-sfdc.heroku.authorization.externalClientApp).
 */
async function writeComputeExternalClientApp(
  host: ComputeAppHost,
  appname: string,
  contactEmail: string,
  sourceDir: string
): Promise<void> {
  const data = { appname, contactEmail };
  const files: [template: string, folder: string, file: string][] = [
    ['eca.eca-meta.xml', 'externalClientApps', `${appname}.eca-meta.xml`],
    ['ecaGlblOauth-meta.xml', 'extlClntAppGlobalOauthSets', `${appname}.ecaGlblOauth-meta.xml`],
    ['ecaOauth-meta.xml', 'extlClntAppOauthSettings', `${appname}_oauth.ecaOauth-meta.xml`],
    ['ecaOauthPlcy-meta.xml', 'extlClntAppOauthPolicies', `${appname}_oauthPlcy.ecaOauthPlcy-meta.xml`]
  ];
  for (const [template, folder, file] of files) {
    await host.render(host.templatePath('compute', 'eca', template), path.join(sourceDir, folder, file), data);
  }
}

/**
 * Adds the compute ignore patterns to a .forceignore, skipping any the file already lists, so running this
 * against a project that already has them (or against an app added later) does not duplicate entries.
 * Creates the file when it does not exist.
 */
export async function ensureComputeForceignore(fs: typeof nodeFs, forceignorePath: string): Promise<void> {
  const existing = await fs.promises.readFile(forceignorePath, 'utf8').catch(() => '');
  const listed = new Set(existing.split(/\r?\n/).map((line) => line.trim()));
  const missing = COMPUTE_FORCEIGNORE_PATTERNS.filter((pattern) => !listed.has(pattern));
  if (missing.length === 0) {
    return;
  }

  const separator = existing === '' || existing.endsWith('\n') ? '' : '\n';
  const header = listed.has(COMPUTE_FORCEIGNORE_HEADER) ? [] : ['', COMPUTE_FORCEIGNORE_HEADER];
  await fs.promises.appendFile(forceignorePath, `${separator}${[...header, ...missing].join('\n')}\n`);
}

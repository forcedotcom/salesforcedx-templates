/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { type ComputeAppOptions, type ProjectOptions, TemplateService, TemplateType } from '../../src/index.js';

const OUTPUT_DIR = path.join('testsoutput', 'computeApp');
const APP_NAME = 'MyComputeApp';
const PROJECT_NAME = 'existingproject';
const PACKAGE_DIR = 'compute-src';

const projectDir = path.join(OUTPUT_DIR, PROJECT_NAME);
const sourceDir = path.join(projectDir, PACKAGE_DIR, 'main', 'default');
const computeAppsDir = path.join(sourceDir, 'computeApps');
const appDir = path.join(computeAppsDir, APP_NAME);

async function remove(file: string) {
  await fs.promises.rm(file, { force: true, recursive: true });
}

function listFiles(root: string, relativeDir = ''): string[] {
  return fs
    .readdirSync(path.join(root, relativeDir), { withFileTypes: true })
    .flatMap((entry) => {
      const relativePath = path.join(relativeDir, entry.name);
      return entry.isDirectory() ? listFiles(root, relativePath) : [relativePath];
    })
    .sort();
}

function read(...segments: string[]): string {
  return fs.readFileSync(path.join(...segments), 'utf8');
}

/** Creates an ordinary project (not a compute one), the kind a developer already has. */
async function createExistingProject() {
  await TemplateService.getInstance().create(TemplateType.Project, {
    outputdir: OUTPUT_DIR,
    projectname: PROJECT_NAME,
    template: 'standard',
    defaultpackagedir: PACKAGE_DIR
  } as ProjectOptions);
}

async function createComputeApp(options: Partial<ComputeAppOptions> = {}) {
  return TemplateService.getInstance().create(TemplateType.ComputeApp, {
    outputdir: computeAppsDir,
    appname: APP_NAME,
    computeLanguage: 'node',
    ...options
  });
}

describe('compute app generator', () => {
  beforeEach(async () => {
    await remove(OUTPUT_DIR);
    await createExistingProject();
  });
  afterAll(async () => remove(OUTPUT_DIR));

  it('checks the app name length before language and contact email', async () => {
    await expect(
      createComputeApp({
        appname: 'A'.repeat(81),
        computeLanguage: undefined,
        computeContactEmail: ''
      })
    ).rejects.toThrow('The app name is 81 characters. Use 80 or fewer.');
  });

  it.each(['', 'dev&ops@example.com'])('rejects a supplied compute contact email %j', async (computeContactEmail) => {
    await expect(createComputeApp({ computeContactEmail })).rejects.toThrow(
      `Invalid computeContactEmail value: '${computeContactEmail}'. Must be an email address.`
    );
  });

  it.each(['\u0001', '\u007f', '\u0080', '\ufffe', '\uffff'])(
    'accepts a compute contact email containing %j as v66 did',
    async (character) => {
      await expect(createComputeApp({ computeContactEmail: `dev@exam${character}ple.com` })).resolves.toBeDefined();
    }
  );

  (['node', 'python'] as const).forEach((computeLanguage) => {
    it(`matches the compute project template's ${computeLanguage} app and External Client App in a custom package directory`, async () => {
      const computeContactEmail = 'dev@example.com';
      await createComputeApp({ computeLanguage, computeContactEmail });

      await TemplateService.getInstance().create(TemplateType.Project, {
        outputdir: OUTPUT_DIR,
        projectname: APP_NAME,
        template: 'compute',
        defaultpackagedir: PACKAGE_DIR,
        computeLanguage,
        computeContactEmail
      } as ProjectOptions);
      const referenceSource = path.join(OUTPUT_DIR, APP_NAME, PACKAGE_DIR, 'main', 'default');
      const files = listFiles(sourceDir);
      expect(files).to.include.members([
        path.join('computeApps', APP_NAME, `${APP_NAME}.computeApp-meta.xml`),
        path.join('externalClientApps', `${APP_NAME}.eca-meta.xml`),
        path.join('extlClntAppGlobalOauthSets', `${APP_NAME}.ecaGlblOauth-meta.xml`),
        path.join('extlClntAppOauthSettings', `${APP_NAME}_oauth.ecaOauth-meta.xml`),
        path.join('extlClntAppOauthPolicies', `${APP_NAME}_oauthPlcy.ecaOauthPlcy-meta.xml`)
      ]);
      expect(files).to.deep.equal(listFiles(referenceSource));
      files.forEach((file) => expect(read(sourceDir, file), file).to.equal(read(referenceSource, file)));
    });
  });

  it('leaves the rest of the existing project alone', async () => {
    const before = listFiles(projectDir);
    await createComputeApp();
    const added = listFiles(projectDir).filter((file) => !before.includes(file));

    expect(added.every((file) => file.startsWith(path.join(PACKAGE_DIR, 'main', 'default', 'computeApps')))).to.be.true;
    expect(read(projectDir, 'sfdx-project.json')).to.contain(PACKAGE_DIR);
  });

  it('adds the compute ignore patterns to the project .forceignore once', async () => {
    await createComputeApp();
    await createComputeApp({ appname: 'SecondApp' });

    const ignored = read(projectDir, '.forceignore').split(/\r?\n/);
    ['.tap/', '.git/', '__pycache__/', 'venv/', 'target/', 'vendor/'].forEach((entry) =>
      expect(
        ignored.filter((line) => line === entry),
        entry
      ).to.have.length(1)
    );
    // Source Deploy/Retrieve ignores a .forceignore that is not at the project root
    expect(fs.existsSync(path.join(appDir, '.forceignore'))).to.be.false;
  });

  it('does not write External Client App metadata without a contact email', async () => {
    await createComputeApp();
    expect(fs.existsSync(path.join(sourceDir, 'externalClientApps'))).to.be.false;
  });

  it('rejects External Client App placement outside computeApps without changing files or .forceignore', async () => {
    const files = listFiles(OUTPUT_DIR);
    const contents = files.map((file) => read(OUTPUT_DIR, file));
    await expect(createComputeApp({ outputdir: projectDir, computeContactEmail: 'dev@example.com' })).rejects.toThrow(
      "Use an output directory named 'computeApps'"
    );
    expect(listFiles(OUTPUT_DIR)).to.deep.equal(files);
    files.forEach((file, index) => expect(read(OUTPUT_DIR, file), file).to.equal(contents[index]));
  });

  it('still creates an app outside a computeApps folder when no contact email is given', async () => {
    const elsewhere = path.join(projectDir, 'somewhere');
    await createComputeApp({ outputdir: elsewhere });
    expect(fs.existsSync(path.join(elsewhere, APP_NAME, `${APP_NAME}.computeApp-meta.xml`))).to.be.true;
  });

  it('works outside a project, without touching any .forceignore', async () => {
    const loose = path.join('testsoutput', 'computeAppLoose');
    await remove(loose);
    try {
      await createComputeApp({ outputdir: path.join(loose, 'computeApps') });
      expect(fs.existsSync(path.join(loose, 'computeApps', APP_NAME, `${APP_NAME}.computeApp-meta.xml`))).to.be.true;
      expect(fs.existsSync(path.join(loose, '.forceignore'))).to.be.false;
    } finally {
      await remove(loose);
    }
  });

  describe('validation', () => {
    it('refuses to overwrite an existing app', async () => {
      await createComputeApp();
      const marker = path.join(appDir, 'src', 'app.js');
      fs.writeFileSync(marker, '// my code');

      await expect(createComputeApp()).rejects.toThrow(`The compute app '${APP_NAME}' already exists`);
      expect(read(marker)).to.equal('// my code');
    });

    ['1App', 'my-app', 'my app', '../escape', 'App_', ''].forEach((appname) => {
      it(`rejects the app name '${appname}'`, async () => {
        await expect(createComputeApp({ appname })).rejects.toThrow();
        expect(fs.existsSync(computeAppsDir)).to.be.false;
      });
    });

    it('accepts a single underscore as v66 did', async () => {
      await createComputeApp({ appname: 'my_app' });
      expect(fs.existsSync(path.join(computeAppsDir, 'my_app'))).to.be.true;
    });

    it('accepts a letters-and-numbers app name', async () => {
      await createComputeApp({ appname: 'MyApp1' });
      expect(fs.existsSync(path.join(computeAppsDir, 'MyApp1'))).to.be.true;
    });

    it('rejects a namespaced app name', async () => {
      await expect(createComputeApp({ appname: 'ns__MyApp' })).rejects.toThrow('2 consecutive underscores');
      expect(fs.existsSync(computeAppsDir)).to.be.false;
    });

    it('rejects a nonstring app name before attempting to use it as a path', async () => {
      await expect(createComputeApp({ appname: ['MyComputeApp'] as never })).rejects.toThrow('Expected string');
      expect(fs.existsSync(computeAppsDir)).to.be.false;
    });

    it('accepts an 80-character app name and rejects 81', async () => {
      await expect(createComputeApp({ appname: 'A'.repeat(81) })).rejects.toThrow(
        'The app name is 81 characters. Use 80 or fewer.'
      );
      expect(fs.existsSync(computeAppsDir)).to.be.false;
      await createComputeApp({ appname: 'A'.repeat(80) });
      expect(fs.existsSync(path.join(computeAppsDir, 'A'.repeat(80), `${'A'.repeat(80)}.computeApp-meta.xml`))).to.be
        .true;
    });

    it('rejects an unsupported language, naming the supported ones', async () => {
      await expect(createComputeApp({ computeLanguage: 'java' as never })).rejects.toThrow(
        "Invalid computeLanguage value: 'java'. Must be one of: node, python."
      );
    });

    ['not-an-email', 'a@b', 'a b@example.com', '<x>@example.com'].forEach((email) => {
      it(`rejects the contact email '${email}'`, async () => {
        await expect(createComputeApp({ computeContactEmail: email })).rejects.toThrow(
          `Invalid computeContactEmail value: '${email}'. Must be an email address.`
        );
        expect(fs.existsSync(computeAppsDir)).to.be.false;
      });
    });
  });
});

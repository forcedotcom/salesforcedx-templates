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

const projectDir = path.join(OUTPUT_DIR, PROJECT_NAME);
const sourceDir = path.join(projectDir, 'force-app', 'main', 'default');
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
    defaultpackagedir: 'force-app'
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
    ).rejects.toThrow(/^Expected a value with a length of at most 80\s+at \["appname"\]$/);
  });

  it.each([
    '',
    'dev&ops@example.com',
    ...['\u0001', '\u007f', '\u0080', '\ufffe', '\uffff'].map((character) => `dev@exam${character}ple.com`)
  ])('rejects a supplied compute contact email %j', async (computeContactEmail) => {
    await expect(createComputeApp({ computeContactEmail })).rejects.toThrow(
      /Invalid computeContactEmail value\. Must be an email address\.\s+at \["computeContactEmail"\]/
    );
  });

  (['node', 'python'] as const).forEach((computeLanguage) => {
    it(`adds a ${computeLanguage} app to an existing project, matching the compute project template`, async () => {
      await createComputeApp({ computeLanguage });

      // Same app files the compute project template writes
      const referenceDir = path.join('testsoutput', 'computeAppReference');
      await remove(referenceDir);
      try {
        await TemplateService.getInstance().create(TemplateType.Project, {
          outputdir: referenceDir,
          projectname: APP_NAME,
          template: 'compute',
          defaultpackagedir: 'force-app',
          computeLanguage
        } as ProjectOptions);
        const referenceApp = path.join(referenceDir, APP_NAME, 'force-app', 'main', 'default', 'computeApps', APP_NAME);
        expect(listFiles(appDir)).to.deep.equal(listFiles(referenceApp));
        listFiles(appDir).forEach((file) => expect(read(appDir, file), file).to.equal(read(referenceApp, file)));
      } finally {
        await remove(referenceDir);
      }
    });
  });

  it('leaves the rest of the existing project alone', async () => {
    const before = listFiles(projectDir);
    await createComputeApp();
    const added = listFiles(projectDir).filter((file) => !before.includes(file));

    expect(added.every((file) => file.startsWith(path.join('force-app', 'main', 'default', 'computeApps')))).to.be.true;
    expect(read(projectDir, 'sfdx-project.json')).to.contain('force-app');
  });

  it('adds the compute ignore patterns to the project .forceignore once', async () => {
    await createComputeApp();
    await createComputeApp({ appname: 'SecondApp' });

    const ignored = read(projectDir, '.forceignore').split(/\r?\n/);
    ['.tap/', '.git/', '__pycache__/', 'target/', 'vendor/'].forEach((entry) =>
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

  it('writes the four External Client App files next to computeApps when given a contact email', async () => {
    await createComputeApp({ computeContactEmail: 'dev@example.com' });

    expect(read(sourceDir, 'externalClientApps', `${APP_NAME}.eca-meta.xml`)).to.contain(
      '<contactEmail>dev@example.com</contactEmail>'
    );
    expect(fs.existsSync(path.join(sourceDir, 'extlClntAppGlobalOauthSets', `${APP_NAME}.ecaGlblOauth-meta.xml`))).to.be
      .true;
    expect(fs.existsSync(path.join(sourceDir, 'extlClntAppOauthSettings', `${APP_NAME}_oauth.ecaOauth-meta.xml`))).to.be
      .true;
    expect(
      fs.existsSync(path.join(sourceDir, 'extlClntAppOauthPolicies', `${APP_NAME}_oauthPlcy.ecaOauthPlcy-meta.xml`))
    ).to.be.true;
  });

  it('refuses a contact email when the app is not in a computeApps folder, writing nothing', async () => {
    const elsewhere = path.join(projectDir, 'somewhere');
    await expect(createComputeApp({ outputdir: elsewhere, computeContactEmail: 'dev@example.com' })).rejects.toThrow(
      "Use an output directory named 'computeApps'"
    );
    expect(fs.existsSync(elsewhere)).to.be.false;
    expect(fs.existsSync(path.join(OUTPUT_DIR, 'externalClientApps'))).to.be.false;
    expect(fs.existsSync(path.join(projectDir, 'externalClientApps'))).to.be.false;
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

    it('rejects a namespaced app name', async () => {
      await expect(createComputeApp({ appname: 'ns__MyApp' })).rejects.toThrow('2 consecutive underscores');
      expect(fs.existsSync(computeAppsDir)).to.be.false;
    });

    it('rejects a nonstring app name before attempting to use it as a path', async () => {
      await expect(createComputeApp({ appname: ['MyComputeApp'] as never })).rejects.toThrow(
        /^Expected string\s+at \["appname"\]$/
      );
      expect(fs.existsSync(computeAppsDir)).to.be.false;
    });

    it('accepts an 80-character app name and rejects 81', async () => {
      await expect(createComputeApp({ appname: 'A'.repeat(81) })).rejects.toThrow('length of at most 80');
      expect(fs.existsSync(computeAppsDir)).to.be.false;
      await createComputeApp({ appname: 'A'.repeat(80) });
      expect(fs.existsSync(path.join(computeAppsDir, 'A'.repeat(80), `${'A'.repeat(80)}.computeApp-meta.xml`))).to.be
        .true;
    });

    it('rejects an unsupported language, naming the supported ones', async () => {
      await expect(createComputeApp({ computeLanguage: 'java' as never })).rejects.toThrow(
        /Expected "node" \| "python"\s+at \["computeLanguage"\]/
      );
    });

    ['not-an-email', 'a@b', 'a b@example.com', '<x>@example.com'].forEach((email) => {
      it(`rejects the contact email '${email}'`, async () => {
        await expect(createComputeApp({ computeContactEmail: email })).rejects.toThrow(/at \["computeContactEmail"\]/);
        expect(fs.existsSync(computeAppsDir)).to.be.false;
      });
    });
  });
});

/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { readFile, rm } from 'node:fs/promises';
import * as path from 'node:path';
import { satisfies } from 'semver';
import { TemplateService, TemplateType } from '../../src/index.js';
import { BUILT_IN_FULL_TEMPLATES } from '../../src/utils/uiBundleTemplateUtils.js';

function assertDependencyVersion(version: string, range: string) {
  expect(satisfies(version, range), `${version} satisfies ${range}`).to.equal(true);
}

async function assertBundleDependencies(bundleDir: string, isAngular: boolean) {
  const manifest = JSON.parse(await readFile(path.join(bundleDir, 'package.json'), 'utf8')) as {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  const lock = JSON.parse(await readFile(path.join(bundleDir, 'package-lock.json'), 'utf8')) as {
    packages: Record<
      string,
      { version: string; dependencies: Record<string, string>; devDependencies?: Record<string, string> }
    >;
  };
  const bundlePackage = isAngular ? '@salesforce/angular-plugin-ui-bundle' : '@salesforce/ui-bundle';
  expect(manifest.dependencies).to.include.all.keys(bundlePackage, '@salesforce/platform-sdk');
  expect(lock.packages[''].dependencies).to.deep.equal(manifest.dependencies);
  expect(lock.packages[''].devDependencies).to.deep.equal(manifest.devDependencies);
  for (const dependency of new Set([bundlePackage, '@salesforce/ui-bundle', '@salesforce/platform-sdk'])) {
    const versions = [
      ...new Set(
        Object.entries(lock.packages)
          .filter(([packagePath]) => packagePath.endsWith(`node_modules/${dependency}`))
          .map(([, pkg]) => pkg.version)
      )
    ];
    expect(versions, dependency).to.have.length(1);
    const [version] = versions;
    assertDependencyVersion(version, '^13.2.1');
    const range =
      manifest.dependencies[dependency] ?? lock.packages[`node_modules/${bundlePackage}`].dependencies[dependency];
    expect(range, `${dependency} declared range`).to.be.a('string');
    assertDependencyVersion(version, range);
    for (const pkg of Object.values(lock.packages)) {
      const dependencyRange = pkg.dependencies?.[dependency];
      if (dependencyRange !== undefined) {
        assertDependencyVersion(version, dependencyRange);
      }
    }
  }
  expect(lock.packages['node_modules/@salesforce/ui-bundle'].dependencies).to.have.property('@salesforce/platform-sdk');
  if (isAngular) {
    expect(lock.packages[`node_modules/${bundlePackage}`].dependencies).to.have.property('@salesforce/ui-bundle');
  }
}

describe('Generated UI bundle dependencies', () => {
  const outputdir = path.join('testsoutput', 'uiBundleDependencies');
  const appname = 'DependencyCheck';

  beforeAll(async () => {
    await rm(outputdir, { recursive: true, force: true });
  });

  it('rejects invalid and out-of-range locked dependency versions', () => {
    for (const version of ['not-a-version', '12.9.0', '14.0.0']) {
      expect(() => assertDependencyVersion(version, '^13.2.1')).to.throw();
    }
    assertDependencyVersion('13.3.1', '^13.2.1');
  });

  for (const template of ['reactbasic', 'angularbasic', 'vuebasic']) {
    it(`generates ${template} with compatible UI bundle dependencies and a matching lockfile`, async () => {
      const bundleOutputdir = path.join(outputdir, template);
      await new TemplateService(process.cwd()).create(TemplateType.UIBundle, {
        template,
        bundlename: appname,
        outputdir: bundleOutputdir,
        internal: true
      });

      await assertBundleDependencies(path.join(bundleOutputdir, appname), template.startsWith('angular'));
    });
  }

  for (const template of BUILT_IN_FULL_TEMPLATES) {
    it(`generates ${template} with compatible UI bundle dependencies and a matching lockfile`, async () => {
      const projectOutputdir = path.join(outputdir, template);
      await new TemplateService(process.cwd()).create(TemplateType.Project, {
        template,
        projectname: appname,
        defaultpackagedir: 'force-app',
        outputdir: projectOutputdir
      });

      await assertBundleDependencies(
        path.join(projectOutputdir, appname, 'force-app', 'main', 'default', 'uiBundles', appname),
        template.startsWith('angular')
      );
    });
  }
});

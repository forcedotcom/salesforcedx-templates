/*
 * Copyright (c) 2025, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import * as path from 'path';
import { camelCaseToTitleCase } from '../utils/camelCaseToTitleCase.js';
import { UI_BUNDLES_DIR } from '../utils/constants.js';
import { CreateUtil } from '../utils/createUtil.js';
import { type UIBundleOptions } from '../utils/types.js';
import { BaseGenerator } from './baseGenerator.js';

const FRAMEWORK_TEMPLATES = [
  { name: 'reactbasic', renderedFiles: ['package.json'] },
  { name: 'angularbasic', renderedFiles: ['package.json', 'angular.json'] },
  { name: 'vuebasic', renderedFiles: ['package.json'] }
] as const;
const WEB_APP_TEMPLATE = { name: 'webappbasic', renderedFiles: [] } as const;
export const UI_BUNDLE_TEMPLATE_NAMES = [
  ...FRAMEWORK_TEMPLATES.map(({ name }) => name),
  WEB_APP_TEMPLATE.name
] as const;

export default class UIBundleGenerator extends BaseGenerator<UIBundleOptions> {
  public validateOptions(): void {
    CreateUtil.checkInputs(this.options.bundlename);
    CreateUtil.checkInputs(this.options.template);

    // Ensure output directory includes 'uiBundles' folder
    if (!this.options.internal) {
      const fileparts = path.resolve(this.outputdir).split(path.sep).filter(Boolean);
      const endsWithUiBundles = fileparts[fileparts.length - 1] === UI_BUNDLES_DIR;
      if (!endsWithUiBundles) {
        this.outputdir = path.join(this.outputdir, UI_BUNDLES_DIR);
      }
    }
  }

  public async generate(): Promise<void> {
    const { bundlename } = this.options;
    const requestedTemplate = this.options.template.toLowerCase();
    const { name, renderedFiles } =
      FRAMEWORK_TEMPLATES.find((template) => template.name === requestedTemplate) ?? WEB_APP_TEMPLATE;
    const masterLabel =
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- An empty label uses the generated title too.
      this.options.masterlabel || camelCaseToTitleCase(bundlename);
    const bundleDir = path.join(this.outputdir, bundlename);
    const metadataTemplate = '_uibundle.uibundle-meta.xml';

    this.sourceRootWithPartialPath(path.join(UI_BUNDLES_DIR, name));
    await this.render(
      this.templatePath(metadataTemplate),
      this.destinationPath(bundleDir, `${bundlename}.uibundle-meta.xml`),
      { apiVersion: this.apiversion, masterLabel }
    );

    for (const file of renderedFiles) {
      await this.render(this.templatePath(file), this.destinationPath(bundleDir, file), { bundlename });
    }

    await this.copyDirectoryRecursive(this.sourceRoot(), bundleDir, new Set([metadataTemplate, ...renderedFiles]));
  }

  private async copyDirectoryRecursive(
    sourceDir: string,
    destDir: string,
    excludeFiles: ReadonlySet<string>
  ): Promise<void> {
    if (!this._fs.existsSync(sourceDir)) {
      return;
    }

    await this._fs.promises.mkdir(destDir, { recursive: true });

    const entries = this._fs.readdirSync(sourceDir, { withFileTypes: true });

    for (const entry of entries) {
      const sourcePath = path.join(sourceDir, entry.name);
      const destPath = path.join(destDir, entry.name);

      // Skip template files that were rendered
      if (excludeFiles.has(entry.name)) {
        continue;
      }

      if (entry.isDirectory()) {
        await this.copyDirectoryRecursive(sourcePath, destPath, excludeFiles);
      } else if (!this._fs.existsSync(destPath)) {
        // Copy file and track it
        const content = await this._fs.promises.readFile(sourcePath);
        await this._fs.promises.mkdir(path.dirname(destPath), {
          recursive: true
        });
        await this._fs.promises.writeFile(destPath, new Uint8Array(content));

        // Register the created file
        const relativePath = path.relative(this._cwd, destPath);
        this.changes.created.push(relativePath);
      }
    }
  }
}

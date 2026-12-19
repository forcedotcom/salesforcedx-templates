/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import * as path from 'path';
import { nls } from '../i18n/index.js';
import { camelCaseToTitleCase } from '../utils/camelCaseToTitleCase.js';
import { CreateUtil, hasOutputDirectory } from '../utils/createUtil.js';
import { type UIEmbeddingOptions } from '../utils/simpleGeneratorOptions.js';
import { uiEmbeddingSrcError, uiEmbeddingTitleError, uiEmbeddingSandboxError } from '../utils/uiEmbedding.js';
import { BaseGenerator } from './baseGenerator.js';

export default class UIEmbeddingGenerator extends BaseGenerator<UIEmbeddingOptions> {
  public validateOptions(): void {
    CreateUtil.checkInputs(this.options.componentname);

    if (!this.options.internal && !hasOutputDirectory(this.outputdir, 'lwc')) {
      throw new Error(nls.localize('MissingLWCDir'));
    }

    const error =
      uiEmbeddingSrcError(this.options.src) ??
      uiEmbeddingTitleError(this.options.title) ??
      uiEmbeddingSandboxError(this.options.sandbox);
    if (error) throw new Error(error);
  }

  public async generate(): Promise<void> {
    const { componentname, src, sandbox, title, internal } = this.options;

    const pascalCaseComponentName = `${componentname.substring(0, 1).toUpperCase()}${componentname.substring(1)}`;
    const camelCaseComponentName = `${componentname.substring(0, 1).toLowerCase()}${componentname.substring(1)}`;

    this.sourceRootWithPartialPath(path.join('uiembedding', 'default'));

    await this.render(
      this.templatePath('default.html'),
      this.destinationPath(path.join(this.outputdir, camelCaseComponentName, `${camelCaseComponentName}.html`)),
      { sandbox, title }
    );

    await this.render(
      this.templatePath('default.js'),
      this.destinationPath(path.join(this.outputdir, camelCaseComponentName, `${camelCaseComponentName}.js`)),
      { pascalCaseComponentName, src }
    );

    await this.render(
      this.templatePath('default.css'),
      this.destinationPath(path.join(this.outputdir, camelCaseComponentName, `${camelCaseComponentName}.css`)),
      {}
    );

    if (!internal) {
      const masterLabel = camelCaseToTitleCase(componentname).replace(/</g, '&lt;').replace(/>/g, '&gt;');
      await this.render(
        this.templatePath('default.js-meta.xml'),
        this.destinationPath(
          path.join(this.outputdir, camelCaseComponentName, `${camelCaseComponentName}.js-meta.xml`)
        ),
        { apiVersion: this.apiversion, masterLabel }
      );
    }
  }
}

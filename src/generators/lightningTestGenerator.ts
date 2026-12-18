/*
 * Copyright (c) 2019, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import * as path from 'path';
import { nls } from '../i18n/index.js';
import { CreateUtil } from '../utils/createUtil.js';
import { type LightningTestOptions } from '../utils/simpleGeneratorOptions.js';
import { BaseGenerator } from './baseGenerator.js';

export default class LightningTestGenerator extends BaseGenerator<LightningTestOptions> {
  public validateOptions(): void {
    CreateUtil.checkInputs(this.options.testname);
    CreateUtil.checkInputs(this.options.template);
  }

  public async generate(): Promise<void> {
    const { template, testname, internal } = this.options;
    this.sourceRootWithPartialPath('lightningtest');

    if (!internal) {
      await this.render(
        this.templatePath('_staticresource.resource-meta.xml'),
        this.destinationPath(path.join(this.outputdir, `${testname}.resource-meta.xml`)),
        {
          description: nls.localize('LightningTest')
        },
        // @ts-expect-error -- Legacy render call includes an unused fourth argument.
        { apiName: testname }
      );
    }
    await this.render(
      this.templatePath(`${template}.resource`),
      this.destinationPath(path.join(this.outputdir, `${testname}.resource`)),
      { apiName: testname }
    );
  }
}

/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import * as path from 'path';
import {
  ensureComputeForceignore,
  prepareComputeApp,
  toComputeAppHost,
  validateComputeAppOptions
} from '../utils/computeApp.js';
import { type ComputeAppOptions } from '../utils/types.js';
import { BaseGenerator } from './baseGenerator.js';

const SFDX_PROJECT_FILE = 'sfdx-project.json';

/**
 * Adds a starter compute app to an existing project. Output matches the compute project template, so the
 * two paths stay interchangeable. `outputdir` is the computeApps folder; the External Client App metadata
 * goes next to it, in the folder that holds computeApps.
 */
export default class ComputeAppGenerator extends BaseGenerator<ComputeAppOptions> {
  public validateOptions(): void {
    validateComputeAppOptions(this.options.appname, this.options, 'standalone');
  }

  public async generate(): Promise<void> {
    this.sourceRootWithPartialPath('project');

    const { appDir, write } = prepareComputeApp(toComputeAppHost(this, this._fs), this.options, {
      kind: 'standalone',
      outputDir: this.outputdir
    });
    await write();

    const projectRoot = this.findProjectRoot(appDir);
    if (projectRoot) {
      await ensureComputeForceignore(this._fs, path.join(projectRoot, '.forceignore'));
    }
  }

  /** Finds the folder holding sfdx-project.json by walking up from dir; undefined when not inside a project. */
  private findProjectRoot(dir: string): string | undefined {
    for (let current = dir; ; current = path.dirname(current)) {
      if (this._fs.existsSync(path.join(current, SFDX_PROJECT_FILE))) {
        return current;
      }
      if (path.dirname(current) === current) {
        return undefined;
      }
    }
  }
}

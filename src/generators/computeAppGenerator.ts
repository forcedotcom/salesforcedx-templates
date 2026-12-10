/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import * as path from 'path';
import {
  CONTACT_EMAIL_PATTERN,
  ensureComputeForceignore,
  toComputeAppHost,
  writeComputeApp,
  writeComputeExternalClientApp
} from '../utils/computeApp.js';
import { CreateUtil } from '../utils/createUtil.js';
import { COMPUTE_LANGUAGES } from '../utils/projectTemplates.js';
import { type ComputeAppOptions } from '../utils/types.js';
import { BaseGenerator } from './baseGenerator.js';

const SFDX_PROJECT_FILE = 'sfdx-project.json';
const COMPUTE_APPS_DIR = 'computeApps';
/** The longest app name the deprecated `sf compute generate` accepted. */
const MAX_APP_NAME_LENGTH = 80;

/**
 * Adds a starter compute app to an existing project. Output matches the compute project template, so the
 * two paths stay interchangeable. `outputdir` is the computeApps folder; the External Client App metadata
 * goes next to it, in the folder that holds computeApps.
 */
export default class ComputeAppGenerator extends BaseGenerator<ComputeAppOptions> {
  public validateOptions(): void {
    // The app name is used in file paths, XML and source code
    CreateUtil.checkInputs(this.options.appname);
    if (this.options.appname.length > MAX_APP_NAME_LENGTH) {
      throw new Error(
        `The app name is ${this.options.appname.length} characters. Use ${MAX_APP_NAME_LENGTH} or fewer.`
      );
    }

    const { computeLanguage, computeContactEmail } = this.options;
    if (!computeLanguage || !COMPUTE_LANGUAGES.includes(computeLanguage)) {
      throw new Error(
        `Invalid computeLanguage value: '${String(computeLanguage)}'. Must be one of: ${COMPUTE_LANGUAGES.join(', ')}.`
      );
    }
    if (computeContactEmail !== undefined && !CONTACT_EMAIL_PATTERN.test(computeContactEmail)) {
      throw new Error(`Invalid computeContactEmail value: '${computeContactEmail}'. Must be an email address.`);
    }
  }

  public async generate(): Promise<void> {
    this.sourceRootWithPartialPath('project');

    const { appname, computeLanguage, computeContactEmail } = this.options;
    const appDir = this.destinationPath(path.join(this.outputdir, appname));

    // The External Client App files go two folders above the app, so they only land in the project when the
    // app sits in a computeApps folder. Refuse before writing anything rather than scatter files elsewhere.
    if (computeContactEmail && path.basename(path.dirname(appDir)) !== COMPUTE_APPS_DIR) {
      throw new Error(
        `The External Client App files are placed next to the '${COMPUTE_APPS_DIR}' folder, but the app would be created in ${path.dirname(appDir)}. Use an output directory named '${COMPUTE_APPS_DIR}', or leave out the contact email.`
      );
    }

    // Generating over an existing app would overwrite the developer's code
    if (this._fs.existsSync(appDir) && this._fs.readdirSync(appDir).length > 0) {
      throw new Error(`The compute app '${appname}' already exists at ${appDir}. Choose a different name.`);
    }

    const host = toComputeAppHost(this, this._fs);
    await writeComputeApp(host, appname, computeLanguage, appDir);

    if (computeContactEmail) {
      await writeComputeExternalClientApp(host, appname, computeContactEmail, path.dirname(path.dirname(appDir)));
    }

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

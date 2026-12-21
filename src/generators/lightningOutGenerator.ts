/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import * as path from 'path';
import {
  normalizeHostDomains,
  validateLightningOutOptions,
  type LightningOutGeneratorOptions,
  type NormalizedHostDomains
} from '../utils/lightningOut.js';
import { BaseGenerator } from './baseGenerator.js';

export default class LightningOutGenerator extends BaseGenerator<LightningOutGeneratorOptions> {
  // validateOptions() initializes this during super(); do not emit a field that resets it afterward.
  declare private normalizedHostDomains: NormalizedHostDomains;

  public validateOptions(): void {
    this.normalizedHostDomains = validateLightningOutOptions(this.options);
  }

  protected override initializeValidatedOptions(): void {
    this.normalizedHostDomains = normalizeHostDomains(this.options.hostDomains ?? []);
  }

  public async generate(): Promise<void> {
    const options = this.options;
    const { appName, runtime, components, site } = options;
    const { origins, fileTokens } = this.normalizedHostDomains;

    this.sourceRootWithPartialPath(path.join('lightningout', 'default'));

    // LightningOutApp
    await this.render(
      this.templatePath('lightningOutApp.xml'),
      this.destinationPath(path.join(this.outputdir, 'lightningOutApps', `${appName}.lightningOutApp-meta.xml`)),
      // Trim each ref so the emitted value matches what isValidComponentRef validated
      // (it validates the trimmed form); otherwise surrounding whitespace would be baked
      // into the XML and fail Core's parseComponentName at deploy.
      {
        name: appName,
        runtime,
        components: (components ?? []).map((c) => c.trim()),
        hostDomains: origins,
        // Authenticated always has ≥ 1 origin; guest omits the element when none were given.
        emitAllowedDomains: origins.length > 0,
        // Core resolves <siteName> trimmed; emit the trimmed form. Omitted when no site.
        site: site?.trim()
      }
    );

    if (runtime === 'CLWR' && options.access === 'guest') {
      // Guest users reach the app through the Experience site's guest profile: no ECA,
      // no OAuth CORS, no cookie settings, and no per-origin CORS entries are needed.
      return;
    }
    // validateOptions guarantees eca is present for every non-guest definition.
    const ecaOpts = options.eca;

    // MyDomainSettings / SecuritySettings — server-side field merge (safe minimal files).
    await this.render(
      this.templatePath('myDomainSettings.xml'),
      this.destinationPath(path.join(this.outputdir, 'settings', 'MyDomain.settings-meta.xml')),
      {}
    );
    await this.render(
      this.templatePath('securitySettings.xml'),
      this.destinationPath(path.join(this.outputdir, 'settings', 'Security.settings-meta.xml')),
      {}
    );

    // CorsWhitelistOrigin — one independent, per-origin file (never clobbers others).
    for (let i = 0; i < origins.length; i++) {
      await this.render(
        this.templatePath('corsWhitelistOrigin.xml'),
        this.destinationPath(
          path.join(this.outputdir, 'corsWhitelistOrigins', `${fileTokens[i]}.corsWhitelistOrigin-meta.xml`)
        ),
        { origin: origins[i] }
      );
    }

    // ExternalClientApplication + OAuth settings trio. Invariants hardcoded:
    // distributionState=Local, single OAuth scope "Web".
    await this.render(
      this.templatePath('externalClientApplication.xml'),
      this.destinationPath(path.join(this.outputdir, 'externalClientApps', `${ecaOpts.name}.eca-meta.xml`)),
      {
        name: ecaOpts.name,
        contactEmail: ecaOpts.contactEmail,
        distributionState: 'Local'
      }
    );
    await this.render(
      this.templatePath('extlClntAppGlobalOauthSettings.xml'),
      this.destinationPath(
        path.join(this.outputdir, 'extlClntAppGlobalOauthSets', `${ecaOpts.name}.ecaGlblOauth-meta.xml`)
      ),
      { name: ecaOpts.name, callbackUrl: ecaOpts.callbackUrl }
    );
    await this.render(
      this.templatePath('extlClntAppOauthSettings.xml'),
      this.destinationPath(path.join(this.outputdir, 'extlClntAppOauthSettings', `${ecaOpts.name}.ecaOauth-meta.xml`)),
      { name: ecaOpts.name, oauthScopes: 'Web' }
    );
  }
}

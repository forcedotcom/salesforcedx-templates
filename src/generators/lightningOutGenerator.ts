/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Result, Schema, SchemaIssue } from 'effect';
import { URL } from 'node:url';
import { inspect } from 'node:util';
import * as path from 'path';
import { nls } from '../i18n/index.js';
import { EMAIL_PATTERN } from '../utils/email.js';
import { isValidComponentRef, normalizeHostDomains, type NormalizedHostDomains } from '../utils/lightningOut.js';
import {
  checkLightningOutEcaName,
  decodeLightningOutAccess,
  decodeLightningOutAppName,
  decodeLightningOutRuntime,
  type LightningOutGeneratorOptions
} from '../utils/types.js';
import { BaseGenerator } from './baseGenerator.js';

// C0/C1 controls, DEL, and the XML 1.0 non-characters U+FFFE/U+FFFF.
const NO_CONTROL_CHARS = Schema.isPattern(/^[^\u0000-\u001f\u007f-\u009f\ufffe\uffff]*$/);
const NON_BLANK = Schema.isPattern(/\S/);
// A lone UTF-16 surrogate cannot be encoded as UTF-8 and would be written as U+FFFD, naming a different site.
const LONE_SURROGATE_RE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;

const isHostDomainArray = Schema.is(Schema.mutable(Schema.Array(Schema.String)));
const isNonBlank = Schema.is(Schema.String.check(NON_BLANK));
const stringWithChecks = (message: string, [first, ...rest]: Parameters<typeof Schema.makeFilterGroup<string>>[0]) =>
  Schema.String.annotate({ message }).check(
    first.annotate({ message }),
    ...rest.map((check) => check.annotate({ message }))
  );
const decodeSiteName = Schema.decodeUnknownResult(
  stringWithChecks(nls.localize('InvalidLightningOutSiteName'), [
    NON_BLANK,
    NO_CONTROL_CHARS,
    Schema.makeFilter((value) => !LONE_SURROGATE_RE.test(value))
  ])
);
const checkEmail = (email: unknown) =>
  Schema.decodeUnknownResult(
    stringWithChecks(nls.localize('InvalidLightningOutContactEmail', display(email)), [
      Schema.isPattern(EMAIL_PATTERN),
      NO_CONTROL_CHARS
    ])
  )(email);
const checkCallbackUrl = (url: unknown) =>
  Schema.decodeUnknownResult(
    stringWithChecks(nls.localize('InvalidLightningOutCallbackUrl', display(url)), [
      Schema.isTrimmed(),
      NO_CONTROL_CHARS,
      Schema.makeFilter((value) => URL.parse(value)?.protocol === 'https:')
    ])
  )(url);
const display = (value: unknown): string => (typeof value === 'string' ? value : inspect(value));
const decodeComponents = Schema.decodeUnknownResult(
  Schema.Array(
    Schema.Unknown.check(
      Schema.makeFilter((value) =>
        typeof value === 'string' && isValidComponentRef(value)
          ? undefined
          : nls.localize('InvalidLightningOutComponent', display(value))
      )
    )
  ).annotate({ message: nls.localize('InvalidLightningOutComponentsType') }),
  { errors: 'all' }
);
const formatComponentIssues = SchemaIssue.makeFormatterStandardSchemaV1();
const isMissing = (value: unknown): boolean => value == null || (typeof value === 'string' && !isNonBlank(value));

export default class LightningOutGenerator extends BaseGenerator<LightningOutGeneratorOptions> {
  // validateOptions() initializes this during super(); do not emit a field that resets it afterward.
  declare private normalizedHostDomains: NormalizedHostDomains;

  public validateOptions(): void {
    const o = this.options;
    const errors: string[] = [];
    // JSON definitions may carry explicit nulls; treat them as absent.
    const site = o.site ?? undefined;
    const runtime: unknown = o.runtime;
    const access = o.access ?? undefined;
    const accessResult = access === undefined ? undefined : decodeLightningOutAccess(access);
    const invalidAccess = accessResult !== undefined && Result.isFailure(accessResult);
    // Invalid access cannot determine whether ECA inputs are needed. Guest with an invalid
    // or missing runtime still only needs to fix its runtime, unless it explicitly chose LWR_CORE.
    const skipEca = invalidAccess || (o.runtime !== 'LWR_CORE' && access === 'guest');
    const eca = skipEca ? undefined : o.eca;
    const hostDomains = o.hostDomains ?? undefined;
    const hostDomainsIsArray = Array.isArray(hostDomains);
    const validHostDomains = isHostDomainArray(hostDomains);

    const missing: string[] = [];
    if (isMissing(o.appName)) {
      missing.push('appName');
    }
    if (!skipEca && isMissing(eca?.name)) {
      missing.push('eca.name');
    }
    if (isMissing(o.runtime)) {
      missing.push('runtime');
    }
    if (!skipEca && (hostDomains === undefined || (hostDomainsIsArray && hostDomains.length === 0))) {
      missing.push('hostDomains');
    }
    if (!skipEca && isMissing(eca?.contactEmail)) {
      missing.push('eca.contactEmail');
    }
    if (!skipEca && isMissing(eca?.callbackUrl)) {
      missing.push('eca.callbackUrl');
    }
    if (missing.length) {
      errors.push(nls.localize('MissingLightningOutInputs', missing.join(', ')));
    }

    if (o.appName != null && o.appName !== '') {
      const result = decodeLightningOutAppName(o.appName);
      if (Result.isFailure(result)) errors.push(result.failure.message);
    }
    if (eca?.name != null && eca.name !== '') {
      const e = checkLightningOutEcaName(eca.name);
      if (e) {
        errors.push(e);
      }
    }
    if (runtime != null && runtime !== '') {
      const result = decodeLightningOutRuntime(runtime);
      if (Result.isFailure(result)) errors.push(result.failure.message);
    }
    if (hostDomains !== undefined && !hostDomainsIsArray) {
      errors.push(nls.localize('InvalidLightningOutHostDomainsType'));
    }
    if (o.runtime === 'LWR_CORE') {
      // Both are CLWR-only concepts; LWR_CORE is always authenticated with no site.
      if (site !== undefined) {
        errors.push(nls.localize('InvalidLightningOutClwrOnly', 'site', o.runtime));
      }
      if (access !== undefined) {
        errors.push(nls.localize('InvalidLightningOutClwrOnly', 'access', o.runtime));
      }
    } else {
      if (invalidAccess) {
        errors.push(accessResult.failure.message);
      }
      if (site !== undefined) {
        const result = decodeSiteName(site);
        if (Result.isFailure(result)) errors.push(result.failure.message);
      }
    }
    if (eca?.contactEmail != null && eca.contactEmail !== '') {
      const result = checkEmail(eca.contactEmail);
      if (Result.isFailure(result)) errors.push(result.failure.message);
    }
    if (eca?.callbackUrl != null && eca.callbackUrl !== '') {
      const result = checkCallbackUrl(eca.callbackUrl);
      if (Result.isFailure(result)) errors.push(result.failure.message);
    }
    const components = o.components ?? undefined;
    if (components !== undefined) {
      const result = decodeComponents(components);
      if (Result.isFailure(result)) {
        errors.push(...formatComponentIssues(result.failure.issue).issues.map(({ message }) => message));
      }
    }

    let normalized: NormalizedHostDomains | undefined;
    if (hostDomainsIsArray && !validHostDomains) {
      errors.push(nls.localize('InvalidLightningOutHostDomainsType'));
    } else if (validHostDomains && hostDomains.length) {
      try {
        normalized = normalizeHostDomains(hostDomains);
      } catch (e) {
        if (!(e instanceof Error)) {
          throw e;
        }
        errors.push(e.message);
      }
    }

    if (errors.length) {
      throw new Error(nls.localize('InvalidLightningOutDefinition', `\n  - ${errors.join('\n  - ')}`));
    }

    this.normalizedHostDomains = normalized ?? { origins: [], fileTokens: [] };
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

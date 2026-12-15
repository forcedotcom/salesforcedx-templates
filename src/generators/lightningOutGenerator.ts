/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Effect, Result, Schema, SchemaGetter, SchemaIssue } from 'effect';
import { URL } from 'node:url';
import { inspect } from 'node:util';
import * as path from 'path';
import { nls } from '../i18n/index.js';
import { NO_CONTROL_CHARS, contactEmailSchema } from '../utils/email.js';
import {
  isValidComponentRef,
  LIGHTNING_OUT_ACCESS_MODES,
  LIGHTNING_OUT_RUNTIMES,
  lightningOutDeveloperName,
  normalizeHostDomains,
  type NormalizedHostDomains
} from '../utils/lightningOut.js';
import { type LightningOutGeneratorOptions } from '../utils/types.js';
import { BaseGenerator } from './baseGenerator.js';

const NON_BLANK = Schema.isPattern(/\S/);
// A lone UTF-16 surrogate cannot be encoded as UTF-8 and would be written as U+FFFD, naming a different site.
const LONE_SURROGATE_RE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;
const display = (value: unknown): string => (typeof value === 'string' ? value : inspect(value));
const siteMessage = nls.localize('InvalidLightningOutSiteName');
const isSiteName = Schema.is(
  Schema.String.check(
    NON_BLANK,
    NO_CONTROL_CHARS,
    Schema.makeFilter((value) => !LONE_SURROGATE_RE.test(value))
  )
);
const siteSchema = Schema.Unknown.check(Schema.makeFilter((value) => (isSiteName(value) ? undefined : siteMessage)));
const runtimeSchema = Schema.Literals(LIGHTNING_OUT_RUNTIMES).annotate({
  message: nls.localize('InvalidLightningOutRuntime', LIGHTNING_OUT_RUNTIMES.join(', '))
});
const accessSchema = Schema.Literals(LIGHTNING_OUT_ACCESS_MODES).annotate({
  message: nls.localize('InvalidLightningOutAccess', LIGHTNING_OUT_ACCESS_MODES.join(', '))
});
const isValidAccess = Schema.is(accessSchema);
const componentsSchema = Schema.Array(
  Schema.Unknown.check(
    Schema.makeFilter((value) =>
      typeof value === 'string' && isValidComponentRef(value)
        ? undefined
        : nls.localize('InvalidLightningOutComponent', display(value))
    )
  )
).annotate({ message: nls.localize('InvalidLightningOutComponentsType') });

const hostDomainsTypeMessage = nls.localize('InvalidLightningOutHostDomainsType');
const hostDomainArray = Schema.Array(Schema.String.annotate({ message: hostDomainsTypeMessage })).annotate({
  message: hostDomainsTypeMessage
});
const normalizedHostDomains = Schema.Struct({
  origins: Schema.mutable(Schema.Array(Schema.String)),
  fileTokens: Schema.mutable(Schema.Array(Schema.String))
});
// The normalized origins need not round-trip: duplicates and spelling variants are discarded.
const normalizeHosts = (arraySchema: typeof hostDomainArray) =>
  arraySchema.pipe(
    Schema.decodeTo(normalizedHostDomains, {
      decode: SchemaGetter.transformEffect((hosts: readonly string[]) =>
        Effect.try({
          try: () => normalizeHostDomains(hosts),
          catch: (error) => {
            if (!(error instanceof Error)) throw error;
            return new SchemaIssue.InvalidValue({ message: error.message });
          }
        })
      ),
      encode: SchemaGetter.transform(({ origins }) => origins)
    })
  );
const optionalHosts = Schema.optionalKey(hostDomainArray.pipe(normalizeHosts));
const requiredHosts = hostDomainArray.check(Schema.isMinLength(1)).pipe(normalizeHosts);
const isContactEmail = Schema.is(contactEmailSchema());
const isCallbackUrl = Schema.is(
  Schema.String.check(
    Schema.isTrimmed(),
    NO_CONTROL_CHARS,
    Schema.makeFilter((value) => URL.parse(value)?.protocol === 'https:')
  )
);
const eca = Schema.Struct({
  name: lightningOutDeveloperName('eca.name', 80),
  contactEmail: Schema.Unknown.check(
    Schema.makeFilter((value) =>
      isContactEmail(value) ? undefined : nls.localize('InvalidLightningOutContactEmail', display(value))
    )
  ),
  callbackUrl: Schema.Unknown.check(
    Schema.makeFilter((value) =>
      isCallbackUrl(value) ? undefined : nls.localize('InvalidLightningOutCallbackUrl', display(value))
    )
  )
});
const sharedFields = {
  appName: lightningOutDeveloperName('appName', 64),
  components: Schema.optionalKey(componentsSchema),
  runtime: runtimeSchema
};
const clwrFields = {
  ...sharedFields,
  site: Schema.optionalKey(siteSchema),
  access: Schema.optionalKey(accessSchema)
};
const coreOnlyAbsent = (field: string) =>
  Schema.optionalKey(
    Schema.Undefined.annotate({
      message: nls.localize('InvalidLightningOutClwrOnly', field, 'LWR_CORE')
    })
  );
const core = Schema.Struct({
  ...sharedFields,
  runtime: Schema.Literal('LWR_CORE'),
  site: coreOnlyAbsent('site'),
  access: coreOnlyAbsent('access'),
  eca,
  hostDomains: requiredHosts
});
const authenticated = Schema.Struct({
  ...clwrFields,
  runtime: Schema.Literal('CLWR'),
  access: Schema.optionalKey(Schema.Literal('authenticated')),
  eca,
  hostDomains: requiredHosts
});
const guest = Schema.Struct({
  ...clwrFields,
  runtime: Schema.Literal('CLWR'),
  access: Schema.Literal('guest'),
  hostDomains: optionalHosts
});
// Selectors are invalid; check independent fields without guessing the ECA requirements.
const invalidSelectors = Schema.Struct({ ...clwrFields, hostDomains: optionalHosts });
const formatIssues = SchemaIssue.makeFormatterDefault();

export default class LightningOutGenerator extends BaseGenerator<LightningOutGeneratorOptions> {
  // validateOptions() initializes this during super(); do not emit a field that resets it afterward.
  declare private normalizedHostDomains: NormalizedHostDomains;

  public validateOptions(): void {
    const { site, access, components, hostDomains, ...required } = this.options;
    // JSON definitions may carry explicit nulls; treat optional nulls as absent.
    const input = {
      ...required,
      ...(site == null ? {} : { site }),
      ...(access == null ? {} : { access }),
      ...(components == null ? {} : { components }),
      ...(hostDomains == null ? {} : { hostDomains })
    };
    const schema =
      input.runtime === 'LWR_CORE'
        ? core
        : input.runtime !== 'CLWR' || (input.access !== undefined && !isValidAccess(input.access))
          ? invalidSelectors
          : input.access === 'guest'
            ? guest
            : authenticated;
    const result = Schema.decodeUnknownResult(schema, { errors: 'all' })(input);
    if (Result.isFailure(result)) {
      throw new Error(nls.localize('InvalidLightningOutDefinition', `\n${formatIssues(result.failure.issue)}`));
    }
    this.normalizedHostDomains = result.success.hostDomains ?? { origins: [], fileTokens: [] };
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

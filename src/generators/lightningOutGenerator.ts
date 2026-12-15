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
const accessMessage = nls.localize('InvalidLightningOutAccess', LIGHTNING_OUT_ACCESS_MODES.join(', '));
const accessSchema = Schema.Literals(LIGHTNING_OUT_ACCESS_MODES);
const isValidAccess = Schema.is(accessSchema);
const componentsSchema = Schema.Array(
  Schema.Unknown.check(
    Schema.makeFilter((value) =>
      typeof value === 'string' && isValidComponentRef(value)
        ? undefined
        : nls.localize('InvalidLightningOutComponent', display(value))
    )
  )
);

const hostDomainsTypeMessage = nls.localize('InvalidLightningOutHostDomainsType');
const hostDomainArraySchema = Schema.Array(Schema.String.annotate({ message: hostDomainsTypeMessage })).annotate({
  message: hostDomainsTypeMessage
});
const normalizedHostDomainsSchema = Schema.Struct({
  origins: Schema.mutable(Schema.Array(Schema.String)),
  fileTokens: Schema.mutable(Schema.Array(Schema.String))
});
// The normalized origins need not round-trip: duplicates and spelling variants are discarded.
const withNormalizedHostDomains = (arraySchema: typeof hostDomainArraySchema) =>
  arraySchema.pipe(
    Schema.decodeTo(normalizedHostDomainsSchema, {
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
const optionalHostDomainsSchema = Schema.optional(hostDomainArraySchema.pipe(withNormalizedHostDomains)).annotate({
  message: hostDomainsTypeMessage
});
const nonEmptyHostDomainsSchema = hostDomainArraySchema.check(Schema.isMinLength(1)).pipe(withNormalizedHostDomains);
const isContactEmail = Schema.is(contactEmailSchema());
const isHttpsCallbackUrl = Schema.is(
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
      isHttpsCallbackUrl(value) ? undefined : nls.localize('InvalidLightningOutCallbackUrl', display(value))
    )
  )
});
const sharedFields = {
  appName: lightningOutDeveloperName('appName', 64),
  components: Schema.optional(componentsSchema).annotate({
    message: nls.localize('InvalidLightningOutComponentsType')
  })
};
const clwrFields = {
  ...sharedFields,
  site: Schema.optional(siteSchema)
};
const forbidInLwrCore = (field: string) =>
  Schema.optionalKey(
    Schema.Undefined.annotate({
      message: nls.localize('InvalidLightningOutClwrOnly', field, 'LWR_CORE')
    })
  );
const lwrCoreSchema = Schema.Struct({
  ...sharedFields,
  runtime: Schema.Literal('LWR_CORE'),
  site: forbidInLwrCore('site'),
  access: forbidInLwrCore('access'),
  eca,
  hostDomains: nonEmptyHostDomainsSchema
});
const clwrAuthenticatedSchema = Schema.Struct({
  ...clwrFields,
  runtime: Schema.Literal('CLWR'),
  access: Schema.optional(Schema.Literal('authenticated')),
  eca,
  hostDomains: nonEmptyHostDomainsSchema
});
const clwrGuestSchema = Schema.Struct({
  ...clwrFields,
  runtime: Schema.Literal('CLWR'),
  access: Schema.Literal('guest'),
  hostDomains: optionalHostDomainsSchema
});
// Selectors are invalid; check independent fields without guessing the ECA requirements.
const invalidRuntimeOrAccessSchema = Schema.Struct({
  ...clwrFields,
  runtime: runtimeSchema,
  access: Schema.optional(accessSchema.annotate({ message: accessMessage })).annotate({ message: accessMessage }),
  hostDomains: optionalHostDomainsSchema
});
const formatIssues = SchemaIssue.makeFormatterDefault();

export default class LightningOutGenerator extends BaseGenerator<LightningOutGeneratorOptions> {
  // validateOptions() initializes this during super(); do not emit a field that resets it afterward.
  declare private normalizedHostDomains: NormalizedHostDomains;

  public validateOptions(): void {
    const { runtime, access } = this.options;
    const schema =
      runtime === 'LWR_CORE'
        ? lwrCoreSchema
        : runtime !== 'CLWR' || (access !== undefined && !isValidAccess(access))
          ? invalidRuntimeOrAccessSchema
          : access === 'guest'
            ? clwrGuestSchema
            : clwrAuthenticatedSchema;
    const result = Schema.decodeUnknownResult(schema, { errors: 'all' })(this.options);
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

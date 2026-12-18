/*
 * Copyright (c) 2019, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import type AnalyticsTemplateGenerator from '../generators/analyticsTemplateGenerator.js';
import type ApexClassGenerator from '../generators/apexClassGenerator.js';
import type ApexTriggerGenerator from '../generators/apexTriggerGenerator.js';
import type { BaseGenerator } from '../generators/baseGenerator.js';
import type ComputeAppGenerator from '../generators/computeAppGenerator.js';
import type DigitalExperienceSiteGenerator from '../generators/digitalExperienceSiteGenerator.js';
import type FlexipageGenerator from '../generators/flexipageGenerator.js';
import type LightningAppGenerator from '../generators/lightningAppGenerator.js';
import type LightningComponentGenerator from '../generators/lightningComponentGenerator.js';
import type LightningEventGenerator from '../generators/lightningEventGenerator.js';
import type LightningInterfaceGenerator from '../generators/lightningInterfaceGenerator.js';
import type LightningOutGenerator from '../generators/lightningOutGenerator.js';
import type LightningTestGenerator from '../generators/lightningTestGenerator.js';
import type ProjectGenerator from '../generators/projectGenerator.js';
import type StaticResourceGenerator from '../generators/staticResourceGenerator.js';
import type UIEmbeddingGenerator from '../generators/uiEmbeddingGenerator.js';
import type VisualforceComponentGenerator from '../generators/visualforceComponentGenerator.js';
import type VisualforcePageGenerator from '../generators/visualforcePageGenerator.js';
import { Effect, Match, Result, Schema, SchemaGetter, SchemaIssue, type Types } from 'effect';
import { extension } from 'mime-types';
import type * as nodeFs from 'node:fs';
import { resolve } from 'node:path';
import { type default as UIBundleGenerator, UI_BUNDLE_TEMPLATE_NAMES } from '../generators/uiBundleGenerator.js';
import { nls } from '../i18n/index.js';
import { computeAppEcaDirectoryError } from './computeApp.js';
import { CreateUtil, hasOutputDirectory, sObjectTypeError, templateNameError } from './createUtil.js';
import { contactEmailSchema } from './email.js';
import {
  LIGHTNING_OUT_ACCESS_MODES,
  LIGHTNING_OUT_RUNTIMES,
  lightningOutCallbackUrlCheck,
  lightningOutComponentCheck,
  lightningOutContactEmailCheck,
  lightningOutDeveloperName,
  lightningOutHostDomains,
  lightningOutRequiredHostDomains,
  lightningOutSiteCheck,
  normalizeHostDomainsEffect
} from './lightningOut.js';
import { COMPUTE_LANGUAGES, PROJECT_TEMPLATES } from './projectTemplates.js';
import { uiEmbeddingSandboxError, uiEmbeddingSrcError, uiEmbeddingTitleError } from './uiEmbedding.js';

export type GeneratorClass<TOptions extends TemplateOptions> = new (
  options: TOptions,
  context?: GeneratorContext,
  cwd?: string
) => BaseGenerator<TOptions>;

/**
 * Optional context for generators allowing fs and template path injection.
 * When not provided, defaults to Node's fs and import.meta.dirname-based template resolution.
 * cwd is owned by TemplateService; pass via constructor param.
 */
export type GeneratorContext = {
  /** Node-fs-compatible object. Defaults to require('node:fs'). Pass memfs for web. */
  readonly fs?: typeof nodeFs;
  /** Absolute path to built-in templates root. Overrides import.meta.dirname-based resolution. */
  readonly templatesRootPath?: string;
};

export type Generators =
  | typeof AnalyticsTemplateGenerator
  | typeof ApexClassGenerator
  | typeof ApexTriggerGenerator
  | typeof FlexipageGenerator
  | typeof LightningAppGenerator
  | typeof LightningComponentGenerator
  | typeof LightningEventGenerator
  | typeof LightningTestGenerator
  | typeof LightningInterfaceGenerator
  | typeof DigitalExperienceSiteGenerator
  | typeof UIEmbeddingGenerator
  | typeof LightningOutGenerator
  | typeof ProjectGenerator
  | typeof StaticResourceGenerator
  | typeof VisualforceComponentGenerator
  | typeof VisualforcePageGenerator
  | typeof UIBundleGenerator
  | typeof ComputeAppGenerator;

/**
 * Available Template types
 * Each template type must have a corresponding generator class:
 * - generator class file should locate in generators/
 * - generator class file should default export a generator class extending SfGenerator
 * - generator class file should have a name same as the type name, except with the first letter lowercased
 */
export enum TemplateType {
  AnalyticsTemplate,
  ApexClass,
  ApexTrigger,
  Flexipage,
  LightningApp,
  LightningComponent,
  LightningEvent,
  LightningInterface,
  LightningTest,
  DigitalExperienceSite,
  UIEmbedding,
  LightningOut,
  Project,
  VisualforceComponent,
  VisualforcePage,
  StaticResource,
  UIBundle,
  ComputeApp
}

export type CreateOutput = {
  outputDir: string;
  created: string[];
  rawOutput: string;
};

// Effect snapshots literal choices, so rebuild these schemas when checking the mutable exports.
const projectTemplate = () => Schema.Literals(PROJECT_TEMPLATES);
const computeLanguage = () => Schema.Literals(COMPUTE_LANGUAGES);
const projectComputeLanguageRequired = () =>
  nls.localize('ProjectComputeLanguageRequired', COMPUTE_LANGUAGES.join(', '));
const templateName = Schema.String.check(Schema.makeFilter(templateNameError));
const MAX_SECONDARY_FIELDS = 11;
const stringArray = Schema.mutable(Schema.Array(Schema.String));
const flexipageSecondaryFields = stringArray.check(Schema.isMaxLength(MAX_SECONDARY_FIELDS));

function recordPageEntityNameError({ template, entityName }: { template: string; entityName?: unknown }) {
  return template === 'RecordPage' && !entityName ? nls.localize('RecordPageRequiresEntityName') : undefined;
}

function computeAppNameError(name: string) {
  return /^[A-Za-z][A-Za-z0-9]*$/.test(name) ? undefined : nls.localize('ComputeAppNameError');
}

const invalidComputeEmail = nls.localize('InvalidComputeContactEmail');
// Unlike Lightning Out, Compute historically rejected these XML metacharacters.
const computeEmail = contactEmailSchema(invalidComputeEmail).check(
  Schema.isPattern(/^[^<>&"']*$/, { message: invalidComputeEmail })
);

export function staticResourceContentTypeError(contenttype: string): string | undefined {
  return extension(contenttype.toLowerCase()) ? undefined : nls.localize('InvalidMimeType');
}

export function digitalExperienceSiteUrlPrefixError(prefix: string): string | undefined {
  // No hyphens or underscores; an empty prefix or one starting with a number is allowed.
  return /^[a-zA-Z0-9]*$/.test(prefix) ? undefined : nls.localize('AlphaNumericValidationError', 'url-path-prefix');
}

const lightningOutEca = Schema.Struct({
  /** ECA DeveloperName (≤ 80 chars). */
  name: Schema.mutableKey(lightningOutDeveloperName('eca.name', 80)),
  /** Required contact email. */
  contactEmail: Schema.mutableKey(Schema.String),
  /** Required absolute https callback/redirect URL. */
  callbackUrl: Schema.mutableKey(Schema.String)
});

// Only decode fields whose runtime contract matches the public schema. Custom template names
// are deliberately validated by template lookup, not by the built-in template literals.
const optionFields = {
  template: Schema.Struct({
    apiversion: Schema.optionalKey(Schema.String),
    outputdir: Schema.optionalKey(Schema.String)
  }),
  analyticsTemplate: Schema.Struct({ templatename: templateName }),
  nonBatchableApexClass: Schema.Struct({
    classname: templateName,
    template: Schema.Literals([
      'DefaultApexClass',
      'BasicUnitTest',
      'ApexUnitTest',
      'ApexException',
      'InboundEmailService',
      'Queueable'
    ]),
    sobjecttype: Schema.optionalKey(Schema.Never)
  }),
  batchableApexClass: Schema.Struct({
    classname: templateName,
    template: Schema.Literal('Batchable'),
    sobjecttype: Schema.optionalKey(
      Schema.String.check(Schema.makeFilter((value) => (value.trim() ? sObjectTypeError(value.trim()) : undefined)))
    )
  }),
  apexTrigger: Schema.Struct({
    triggername: templateName,
    triggerevents: Schema.mutable(
      Schema.Array(
        Schema.Literals([
          'before insert',
          'before update',
          'before delete',
          'after insert',
          'after update',
          'after delete',
          'after undelete'
        ])
      )
    ),
    sobject: Schema.String,
    template: Schema.Literal('ApexTrigger')
  }),
  lightningApp: Schema.Struct({
    appname: templateName,
    template: Schema.Literal('DefaultLightningApp'),
    internal: Schema.Boolean
  }),
  lightningComponent: Schema.Struct({
    componentname: templateName,
    template: Schema.Literals(['default', 'analyticsDashboard', 'analyticsDashboardWithStep', 'typeScript']),
    type: Schema.Literals(['aura', 'lwc']),
    internal: Schema.Boolean
  }),
  lightningEvent: Schema.Struct({
    eventname: templateName,
    template: Schema.Literal('DefaultLightningEvt'),
    internal: Schema.Boolean
  }),
  lightningInterface: Schema.Struct({
    interfacename: templateName,
    template: Schema.Literal('DefaultLightningIntf'),
    internal: Schema.Boolean
  }),
  lightningTest: Schema.Struct({
    template: Schema.Literal('DefaultLightningTest'),
    testname: templateName,
    internal: Schema.Boolean
  }),
  uiEmbedding: Schema.Struct({
    componentname: templateName,
    src: Schema.String.check(Schema.makeFilter(uiEmbeddingSrcError)),
    sandbox: Schema.String.check(Schema.makeFilter(uiEmbeddingSandboxError)),
    title: Schema.String.check(Schema.makeFilter(uiEmbeddingTitleError)),
    internal: Schema.Boolean
  }),
  lightningOutBase: Schema.Struct({
    /** LightningOutApp DeveloperName AND <applicationName> value (≤ 64 chars). */
    appName: lightningOutDeveloperName('appName', 64),
    /** Optional component references exposed by the app (LWC "c/x" or Aura "c:X"). */
    components: Schema.optionalKey(Schema.mutable(Schema.Array(Schema.String.check(lightningOutComponentCheck)))),
    /**
     * CLWR only. Experience site (Network) name, emitted as <sites><siteName>.
     * Deployable at API 69.0+; the caller owns any API-version policy.
     * Omitting it for CLWR writes no <sites>, and deploying that file at API 69.0+ removes the app's
     * existing site link (including one made in Setup), so callers should require it for CLWR.
     */
    site: Schema.optionalKey(Schema.String.check(lightningOutSiteCheck))
  }),
  lightningOut: Schema.Struct({
    runtime: Schema.Literals(LIGHTNING_OUT_RUNTIMES),
    /** Required explicit http(s) origins for external host pages that embed the app. */
    hostDomains: stringArray,
    /** Required External Client Application (OAuth) settings. */
    eca: lightningOutEca,
    /** CLWR only. 'authenticated' (default); LWR_CORE is always authenticated. */
    access: Schema.optionalKey(Schema.Literals(LIGHTNING_OUT_ACCESS_MODES))
  }),
  lightningOutGuest: Schema.Struct({
    runtime: Schema.Literal('CLWR'),
    access: Schema.Literal('guest'),
    /** Optional explicit http(s) embed origins; when supplied, they populate <allowedDomains>. */
    hostDomains: Schema.optionalKey(stringArray),
    /** Ignored for guest access; no ECA files are emitted. */
    eca: Schema.optionalKey(lightningOutEca)
  }),
  project: Schema.Struct({
    projectname: Schema.String,
    defaultpackagedir: Schema.String,
    /** Namespace; `namespace` was a reserved keyword for the Yeoman generator. */
    ns: Schema.String,
    template: projectTemplate(),
    manifest: Schema.Boolean,
    loginurl: Schema.String,
    lwcLanguage: Schema.optionalKey(Schema.Literals(['javascript', 'typescript'])),
    /** Language of the starter app. Required when template is 'compute'; ignored otherwise. */
    computeLanguage: Schema.optionalKey(computeLanguage()),
    /**
     * Contact email for the compute app's External Client App. When set with the 'compute' template, the
     * External Client App metadata that AppLink callouts need is also generated; ignored otherwise.
     */
    computeContactEmail: Schema.optionalKey(Schema.String)
  }),
  computeApp: Schema.Struct({
    /** Name of the compute app. Also the folder name and the name of its External Client App. */
    appname: Schema.String.check(Schema.isMaxLength(80)),
    /** Language of the starter app. */
    computeLanguage: computeLanguage(),
    /**
     * Contact email for the app's External Client App. When set, the External Client App metadata that
     * AppLink callouts need is also generated, next to the computeApps folder.
     */
    computeContactEmail: Schema.optionalKey(Schema.String)
  }),
  visualforceComponent: Schema.Struct({
    componentname: templateName,
    label: Schema.String,
    template: Schema.Literal('DefaultVFComponent')
  }),
  visualforcePage: Schema.Struct({
    pagename: templateName,
    label: Schema.String,
    template: Schema.Literal('DefaultVFPage')
  }),
  staticResource: Schema.Struct({
    resourcename: templateName,
    contenttype: Schema.String.check(Schema.makeFilter(staticResourceContentTypeError)),
    template: Schema.Literal('empty')
  }),
  uiBundle: Schema.Struct({
    bundlename: templateName,
    template: Schema.String,
    masterlabel: Schema.optionalKey(Schema.String),
    internal: Schema.optionalKey(Schema.Boolean)
  }),
  flexipage: Schema.Struct({
    flexipagename: templateName,
    template: Schema.Literals(['RecordPage', 'AppPage', 'HomePage']),
    flexipageTemplatesGitRepo: Schema.optionalKey(Schema.String), // Uses local templates if not provided
    forceLoadingRemoteRepo: Schema.optionalKey(Schema.Boolean),
    masterlabel: Schema.optionalKey(Schema.String),
    description: Schema.optionalKey(Schema.String),
    internal: Schema.optionalKey(Schema.Boolean),
    // RecordPage specific options
    entityName: Schema.optionalKey(Schema.String), // Required for RecordPage (e.g., 'Account', 'Rental_Property__c')
    primaryField: Schema.optionalKey(Schema.String), // Single primary field for dynamic highlights (e.g., 'Name')
    secondaryFields: Schema.optional(flexipageSecondaryFields),
    detailFields: Schema.optionalKey(stringArray) // Fields to display in the Details tab field section
  }),
  digitalExperienceSite: Schema.Struct({
    template: templateName,
    sitename: Schema.String,
    urlpathprefix: Schema.String.check(Schema.makeFilter(digitalExperienceSiteUrlPrefixError)),
    adminemail: Schema.String
  })
};

const withTemplateOptions = Schema.fieldsAssign(optionFields.template.fields);
// These generators resolve template names against the built-in and custom directories.
const withCustomTemplateName = Schema.fieldsAssign({ template: templateName });

const batchableApexClassOptions = optionFields.batchableApexClass.pipe(withTemplateOptions);
const nonBatchableApexClassOptions = optionFields.nonBatchableApexClass.pipe(
  withCustomTemplateName,
  withTemplateOptions
);
const ApexClassOptionsSchema = Schema.Union([batchableApexClassOptions, nonBatchableApexClassOptions]);

const withLightningOutBase = Schema.fieldsAssign({
  ...optionFields.lightningOutBase.fields,
  ...optionFields.template.fields
});
// Validate normalization without replacing the raw domains passed to the generator.
const withValidHostDomains = (domains: typeof lightningOutHostDomains) =>
  domains.pipe(
    Schema.decodeTo(stringArray, {
      decode: SchemaGetter.transformEffect((hosts) => Effect.as(normalizeHostDomainsEffect(hosts), hosts)),
      encode: SchemaGetter.passthrough()
    })
  );
const withLightningOutAuthentication = Schema.fieldsAssign({
  hostDomains: withValidHostDomains(lightningOutRequiredHostDomains),
  eca: lightningOutEca.pipe(
    Schema.fieldsAssign({
      contactEmail: Schema.mutableKey(Schema.String.check(lightningOutContactEmailCheck)),
      callbackUrl: Schema.mutableKey(Schema.String.check(lightningOutCallbackUrlCheck))
    })
  )
});
const lwrCoreOptions = optionFields.lightningOut.pipe(
  withLightningOutBase,
  withLightningOutAuthentication,
  Schema.fieldsAssign({
    runtime: Schema.Literal('LWR_CORE'),
    access: Schema.optionalKey(Schema.Never),
    site: Schema.optionalKey(Schema.Never)
  })
);
const clwrAuthenticatedOptions = optionFields.lightningOut.pipe(
  withLightningOutBase,
  withLightningOutAuthentication,
  Schema.fieldsAssign({
    runtime: Schema.Literal('CLWR'),
    access: Schema.optionalKey(Schema.Literal('authenticated'))
  })
);
const clwrGuestOptions = optionFields.lightningOutGuest.pipe(
  withLightningOutBase,
  Schema.fieldsAssign({ hostDomains: Schema.optionalKey(withValidHostDomains(lightningOutHostDomains)) })
);
const LightningOutOptionsSchema = Schema.Union([lwrCoreOptions, clwrAuthenticatedOptions, clwrGuestOptions]);

const isBatchableRequest = Schema.is(
  Schema.Struct({ options: Schema.Struct({ template: Schema.Literal('Batchable') }) })
);
const lightningOutSelectors = Schema.Struct({
  options: Schema.Struct({
    runtime: optionFields.lightningOut.fields.runtime,
    access: optionFields.lightningOut.fields.access
  })
});

const outputDirectoryMessages = {
  aura: 'MissingAuraDir',
  lwc: 'MissingLWCDir',
  waveTemplates: 'MissingWaveTemplatesDir'
} as const;
const outputDirectoryIssue = (
  directory: keyof typeof outputDirectoryMessages,
  outputdir?: string,
  internal?: boolean
) =>
  internal || hasOutputDirectory(outputdir, directory)
    ? undefined
    : { path: ['outputdir'], issue: nls.localize(outputDirectoryMessages[directory]) };
const checkOutputDirectory = (directory: keyof typeof outputDirectoryMessages) =>
  Schema.makeFilter(({ outputdir, internal }: { outputdir?: string; internal?: boolean }) =>
    outputDirectoryIssue(directory, outputdir, internal)
  );
const checkLightningComponentOutputDirectory = Schema.makeFilter(
  ({ outputdir, internal, type }: Pick<LightningComponentOptions, 'outputdir' | 'internal' | 'type'>) =>
    outputDirectoryIssue(type, outputdir, internal)
);

const decodeComputeEmailValue = Schema.decodeResult(computeEmail);
const checkProjectComputeOptions = Schema.makeFilter(
  ({ template, projectname, computeLanguage: language, computeContactEmail }: ProjectOptions) => {
    if (template !== 'compute') return undefined;
    const issues: Schema.FilterIssue[] = [];
    const nameError = templateNameError(projectname) ?? computeAppNameError(projectname);
    if (nameError) issues.push({ path: ['projectname'], issue: nameError });
    if (!language) issues.push({ path: ['computeLanguage'], issue: projectComputeLanguageRequired() });
    if (computeContactEmail !== undefined) {
      const email = decodeComputeEmailValue(computeContactEmail);
      if (Result.isFailure(email)) issues.push({ path: ['computeContactEmail'], issue: email.failure.issue });
    }
    return issues;
  }
);
const isUIBundleTemplate = Schema.is(Schema.Literals(UI_BUNDLE_TEMPLATE_NAMES));
const uiBundleTemplate = templateName.check(
  Schema.makeFilter((value) =>
    isUIBundleTemplate(value.toLowerCase())
      ? undefined
      : nls.localize('InvalidUIBundleTemplate', UI_BUNDLE_TEMPLATE_NAMES.join(', '))
  )
);

const generateRequestBranch = <const T extends TemplateType, const Options extends Schema.Top>(
  templateType: T,
  options: Options
) =>
  Schema.Struct({
    templateType: Schema.Literal(templateType),
    options,
    customTemplatesRootPathOrGitRepo: Schema.optional(Schema.String)
  });

// Rebuild the project and compute choices from the exported lists at validation time.
const makeGenerateRequestSchema = () =>
  Schema.Union([
    generateRequestBranch(
      TemplateType.AnalyticsTemplate,
      optionFields.analyticsTemplate.pipe(withTemplateOptions).check(checkOutputDirectory('waveTemplates'))
    ),
    generateRequestBranch(TemplateType.ApexClass, ApexClassOptionsSchema),
    generateRequestBranch(
      TemplateType.ApexTrigger,
      optionFields.apexTrigger.pipe(withCustomTemplateName, withTemplateOptions)
    ),
    generateRequestBranch(
      TemplateType.Flexipage,
      optionFields.flexipage.pipe(withTemplateOptions).check(
        Schema.makeFilter((options) => {
          const issue = recordPageEntityNameError(options);
          return issue ? { path: ['entityName'], issue } : undefined;
        })
      )
    ),
    generateRequestBranch(
      TemplateType.LightningApp,
      optionFields.lightningApp.pipe(withCustomTemplateName, withTemplateOptions).check(checkOutputDirectory('aura'))
    ),
    generateRequestBranch(
      TemplateType.LightningComponent,
      optionFields.lightningComponent
        .pipe(withCustomTemplateName, withTemplateOptions)
        .check(checkLightningComponentOutputDirectory)
    ),
    generateRequestBranch(
      TemplateType.LightningEvent,
      optionFields.lightningEvent.pipe(withCustomTemplateName, withTemplateOptions).check(checkOutputDirectory('aura'))
    ),
    generateRequestBranch(
      TemplateType.LightningInterface,
      optionFields.lightningInterface
        .pipe(withCustomTemplateName, withTemplateOptions)
        .check(checkOutputDirectory('aura'))
    ),
    generateRequestBranch(
      TemplateType.LightningTest,
      optionFields.lightningTest.pipe(withCustomTemplateName, withTemplateOptions)
    ),
    generateRequestBranch(
      TemplateType.DigitalExperienceSite,
      optionFields.digitalExperienceSite.pipe(withTemplateOptions)
    ),
    generateRequestBranch(
      TemplateType.UIEmbedding,
      optionFields.uiEmbedding.pipe(withTemplateOptions).check(checkOutputDirectory('lwc'))
    ),
    generateRequestBranch(TemplateType.LightningOut, LightningOutOptionsSchema),
    generateRequestBranch(
      TemplateType.Project,
      optionFields.project
        .pipe(
          withTemplateOptions,
          Schema.fieldsAssign({
            template: projectTemplate().check(Schema.makeFilter(templateNameError)),
            computeLanguage: Schema.optionalKey(computeLanguage())
          })
        )
        .check(checkProjectComputeOptions)
    ),
    generateRequestBranch(
      TemplateType.VisualforceComponent,
      optionFields.visualforceComponent.pipe(withCustomTemplateName, withTemplateOptions)
    ),
    generateRequestBranch(
      TemplateType.VisualforcePage,
      optionFields.visualforcePage.pipe(withCustomTemplateName, withTemplateOptions)
    ),
    generateRequestBranch(TemplateType.StaticResource, optionFields.staticResource.pipe(withTemplateOptions)),
    generateRequestBranch(
      TemplateType.UIBundle,
      optionFields.uiBundle.pipe(withTemplateOptions, Schema.fieldsAssign({ template: uiBundleTemplate }))
    ),
    generateRequestBranch(
      TemplateType.ComputeApp,
      optionFields.computeApp
        .pipe(
          withTemplateOptions,
          Schema.fieldsAssign({
            appname: optionFields.computeApp.fields.appname.check(
              Schema.makeFilter((name) => templateNameError(name) ?? computeAppNameError(name))
            ),
            computeLanguage: computeLanguage(),
            computeContactEmail: Schema.optionalKey(computeEmail)
          })
        )
        .check(
          Schema.makeFilter(({ outputdir, computeContactEmail }) => {
            const issue = computeAppEcaDirectoryError(resolve(outputdir ?? '.'), computeContactEmail);
            return issue ? { path: ['outputdir'], issue } : undefined;
          })
        )
    )
  ]).pipe(Schema.toTaggedUnion('templateType'));

export type GenerateRequest = Schema.Codec.Encoded<ReturnType<typeof makeGenerateRequestSchema>>;

export const decodeGenerateRequest = Effect.fnUntraced(function* (request: unknown) {
  const schema = makeGenerateRequestSchema();
  // Validate the discriminator first so a missing or invalid value is reported at templateType.
  const { templateType } = yield* Schema.decodeUnknownEffect(
    Schema.Struct({ templateType: Schema.Literals(schema.discriminants) })
  )(request);
  const parseOptions = { errors: 'all', onExcessProperty: 'error' } as const;
  if (templateType === TemplateType.LightningOut) {
    const {
      options: { runtime, access }
    } = yield* Schema.decodeUnknownEffect(lightningOutSelectors, { errors: 'all' })(request);
    const options =
      runtime === 'LWR_CORE' ? lwrCoreOptions : access === 'guest' ? clwrGuestOptions : clwrAuthenticatedOptions;
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  if (templateType === TemplateType.ApexClass) {
    const options = isBatchableRequest(request) ? batchableApexClassOptions : nonBatchableApexClassOptions;
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  const branch = Match.value<TemplateType>(templateType).pipe(
    Match.when(Match.is(...schema.discriminants), (type) => schema.cases[type]),
    Match.exhaustive
  );
  return yield* Schema.decodeUnknownEffect(branch, parseOptions)(request);
});

// Public options remain writable, including for callers that extend these interfaces.
type OptionFields<K extends keyof typeof optionFields> = Types.Mutable<(typeof optionFields)[K]['Type']>;

export function checkProjectTemplate(template: unknown): void {
  Schema.decodeUnknownSync(Schema.Struct({ template: projectTemplate() }))({ template });
}

export function checkComputeLanguage(value: unknown): void {
  Schema.decodeUnknownSync(Schema.Struct({ computeLanguage: computeLanguage() }))(
    value ? { computeLanguage: value } : {}
  );
}

const decodeFlexipageTemplate = Schema.decodeUnknownSync(
  Schema.Struct({ template: optionFields.flexipage.fields.template, entityName: Schema.Unknown }).check(
    Schema.makeFilter(recordPageEntityNameError)
  )
);
export function checkFlexipageTemplate(template: unknown, entityName?: unknown): void {
  decodeFlexipageTemplate({ template, entityName });
}

const decodeFlexipageSecondaryFields = Schema.decodeUnknownResult(
  // The generator treats null as no fields for JavaScript callers.
  Schema.Struct({ secondaryFields: Schema.optional(Schema.NullOr(flexipageSecondaryFields)) }),
  { reportInput: true }
);
const formatFlexipageSecondaryFields = SchemaIssue.makeFormatterStandardSchemaV1({
  checkHook: ({ input }) =>
    Array.isArray(input)
      ? nls.localize('TooManySecondaryFields', input.length.toString(), MAX_SECONDARY_FIELDS.toString())
      : undefined
});
export function checkFlexipageSecondaryFields(options: Pick<FlexipageOptions, 'secondaryFields'>): void {
  const result = decodeFlexipageSecondaryFields(options);
  if (Result.isFailure(result)) {
    throw new Error(formatFlexipageSecondaryFields(result.failure.issue).issues[0]?.message ?? result.failure.message);
  }
}

const decodeLwcLanguage = Schema.decodeUnknownSync(
  Schema.Struct({ lwcLanguage: optionFields.project.fields.lwcLanguage })
);
const decodeComputeEmail = Schema.decodeUnknownSync(Schema.Struct({ computeContactEmail: computeEmail }));
function checkComputeEmail(value: string | undefined): void {
  if (value !== undefined) decodeComputeEmail({ computeContactEmail: String(value) });
}

const decodeComputeAppName = Schema.decodeUnknownSync(
  Schema.Struct({ appname: optionFields.computeApp.fields.appname })
);

export function validateProjectOptions(options: ProjectOptions): void {
  CreateUtil.checkInputs(options.template);
  checkProjectTemplate(options.template);
  if (options.lwcLanguage) decodeLwcLanguage({ lwcLanguage: options.lwcLanguage });
  if (options.template === 'compute') {
    // The project name is also used in app paths, XML and source code.
    checkComputeAppName(options.projectname);
    if (!options.computeLanguage) {
      throw new Error(projectComputeLanguageRequired());
    }
    checkComputeLanguage(options.computeLanguage);
    checkComputeEmail(options.computeContactEmail);
  }
}

/** Compute app names are stricter than the shared name check: the deploy rejects underscores. */
function checkComputeAppName(name: string): void {
  CreateUtil.checkInputs(name);
  const error = computeAppNameError(name);
  if (error) throw new Error(error);
}

export function validateComputeAppOptions(options: ComputeAppOptions): void {
  const { appname } = decodeComputeAppName(options);
  checkComputeAppName(appname);
  checkComputeLanguage(options.computeLanguage);
  checkComputeEmail(options.computeContactEmail);
}

/**
 * Template Options
 * If not supplied, the apiversion and outputdir use default values.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Preserve the public interface.
export interface TemplateOptions extends OptionFields<'template'> {}

export interface AnalyticsTemplateOptions extends TemplateOptions, OptionFields<'analyticsTemplate'> {}

export type ApexClassOptions = TemplateOptions &
  (OptionFields<'nonBatchableApexClass'> | OptionFields<'batchableApexClass'>);

export interface ApexTriggerOptions extends TemplateOptions, OptionFields<'apexTrigger'> {}

export interface LightningAppOptions extends TemplateOptions, OptionFields<'lightningApp'> {}

export interface LightningComponentOptions extends TemplateOptions, OptionFields<'lightningComponent'> {}

export interface LightningEventOptions extends TemplateOptions, OptionFields<'lightningEvent'> {}

export interface LightningInterfaceOptions extends TemplateOptions, OptionFields<'lightningInterface'> {}

export interface LightningTestOptions extends TemplateOptions, OptionFields<'lightningTest'> {}

export interface UIEmbeddingOptions extends TemplateOptions, OptionFields<'uiEmbedding'> {}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Preserve the public interface.
export interface LightningOutEcaOptions extends Types.Mutable<typeof lightningOutEca.Type> {}

/** 'guest' | 'authenticated' — derived from the runtime list so the two cannot drift. */
export type LightningOutAccess = (typeof LIGHTNING_OUT_ACCESS_MODES)[number];

interface LightningOutBaseOptions extends TemplateOptions, OptionFields<'lightningOutBase'> {}

/** Authenticated Lightning Out options; required fields preserve the existing public contract. */
export interface LightningOutOptions extends LightningOutBaseOptions, OptionFields<'lightningOut'> {}

/** CLWR guest options; ECA and host domains are optional, and only the app file is emitted. */
export interface LightningOutGuestOptions extends LightningOutBaseOptions, OptionFields<'lightningOutGuest'> {}

export type LightningOutGeneratorOptions = LightningOutOptions | LightningOutGuestOptions;

export interface ProjectOptions extends TemplateOptions, OptionFields<'project'> {}

export interface ComputeAppOptions extends TemplateOptions, OptionFields<'computeApp'> {}

export interface VisualforceComponentOptions extends TemplateOptions, OptionFields<'visualforceComponent'> {}

export interface VisualforcePageOptions extends TemplateOptions, OptionFields<'visualforcePage'> {}

export interface StaticResourceOptions extends TemplateOptions, OptionFields<'staticResource'> {}

export interface UIBundleOptions extends TemplateOptions, OptionFields<'uiBundle'> {}

export interface FlexipageOptions extends TemplateOptions, OptionFields<'flexipage'> {}

export interface DigitalExperienceSiteOptions extends TemplateOptions, OptionFields<'digitalExperienceSite'> {}

/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Schema } from 'effect';
import { extension } from 'mime-types';
import { nls } from '../i18n/index.js';
import { hasOutputDirectory, sObjectTypeError } from './createUtil.js';
import { templateName, withTemplateOptions, type TemplateOptions } from './generatorTypes.js';
import { uiEmbeddingSandboxError, uiEmbeddingSrcError, uiEmbeddingTitleError } from './uiEmbedding.js';

// These generators resolve template names against the built-in and custom directories.
const withCustomTemplateName = Schema.fieldsAssign({ template: templateName });
const withOptionalInternal = Schema.fieldsAssign({ internal: Schema.optional(Schema.Boolean) });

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

const analyticsTemplateOptions = Schema.Struct({ templatename: templateName });
export type AnalyticsTemplateOptions = TemplateOptions & typeof analyticsTemplateOptions.Type;
export const AnalyticsTemplateOptionsSchema = analyticsTemplateOptions
  .pipe(withTemplateOptions)
  .check(checkOutputDirectory('waveTemplates'));

const nonBatchableApexClass = Schema.Struct({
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
});
const batchableApexClass = Schema.Struct({
  classname: templateName,
  template: Schema.Literal('Batchable'),
  sobjecttype: Schema.optionalKey(
    Schema.String.check(Schema.makeFilter((value) => (value.trim() ? sObjectTypeError(value.trim()) : undefined)))
  )
});
export type ApexClassOptions = TemplateOptions & (typeof nonBatchableApexClass.Type | typeof batchableApexClass.Type);

const batchableApexClassOptions = batchableApexClass.pipe(withTemplateOptions);
const nonBatchableApexClassOptions = nonBatchableApexClass.pipe(
  withCustomTemplateName,
  withTemplateOptions,
  Schema.fieldsAssign({ sobjecttype: Schema.optional(Schema.Unknown) })
);
export const ApexClassOptionsSchema = Schema.Union([batchableApexClassOptions, nonBatchableApexClassOptions]);

const isBatchableRequest = Schema.is(
  Schema.Struct({ options: Schema.Struct({ template: Schema.Literal('Batchable') }) })
);
export function selectApexClassOptionsSchema(request: unknown) {
  return isBatchableRequest(request) ? batchableApexClassOptions : nonBatchableApexClassOptions;
}

const apexTriggerOptions = Schema.Struct({
  triggername: templateName,
  triggerevents: Schema.Array(
    Schema.Literals([
      'before insert',
      'before update',
      'before delete',
      'after insert',
      'after update',
      'after delete',
      'after undelete'
    ])
  ),
  sobject: Schema.String,
  template: Schema.Literal('ApexTrigger')
});
export type ApexTriggerOptions = TemplateOptions & typeof apexTriggerOptions.Type;
export const ApexTriggerOptionsSchema = apexTriggerOptions.pipe(
  withCustomTemplateName,
  withTemplateOptions,
  Schema.fieldsAssign({
    triggerevents: Schema.optional(Schema.Union([Schema.Array(Schema.Unknown), Schema.String])),
    sobject: Schema.optional(Schema.String)
  })
);

const lightningAppOptions = Schema.Struct({
  appname: templateName,
  template: Schema.Literal('DefaultLightningApp'),
  internal: Schema.Boolean
});
export type LightningAppOptions = TemplateOptions & typeof lightningAppOptions.Type;
export const LightningAppOptionsSchema = lightningAppOptions
  .pipe(withCustomTemplateName, withTemplateOptions, withOptionalInternal)
  .check(checkOutputDirectory('aura'));

const lightningComponentOptions = Schema.Struct({
  componentname: templateName,
  template: Schema.Literals(['default', 'analyticsDashboard', 'analyticsDashboardWithStep', 'typeScript']),
  type: Schema.Literals(['aura', 'lwc']),
  internal: Schema.Boolean
});
export type LightningComponentOptions = TemplateOptions & typeof lightningComponentOptions.Type;
const checkLightningComponentOutputDirectory = Schema.makeFilter(
  ({
    outputdir,
    internal,
    type
  }: Pick<LightningComponentOptions, 'outputdir' | 'type'> & Partial<Pick<LightningComponentOptions, 'internal'>>) =>
    outputDirectoryIssue(type, outputdir, internal)
);
export const LightningComponentOptionsSchema = lightningComponentOptions
  .pipe(withCustomTemplateName, withTemplateOptions, withOptionalInternal)
  .check(checkLightningComponentOutputDirectory);

const lightningEventOptions = Schema.Struct({
  eventname: templateName,
  template: Schema.Literal('DefaultLightningEvt'),
  internal: Schema.Boolean
});
export type LightningEventOptions = TemplateOptions & typeof lightningEventOptions.Type;
export const LightningEventOptionsSchema = lightningEventOptions
  .pipe(withCustomTemplateName, withTemplateOptions, withOptionalInternal)
  .check(checkOutputDirectory('aura'));

const lightningInterfaceOptions = Schema.Struct({
  interfacename: templateName,
  template: Schema.Literal('DefaultLightningIntf'),
  internal: Schema.Boolean
});
export type LightningInterfaceOptions = TemplateOptions & typeof lightningInterfaceOptions.Type;
export const LightningInterfaceOptionsSchema = lightningInterfaceOptions
  .pipe(withCustomTemplateName, withTemplateOptions, withOptionalInternal)
  .check(checkOutputDirectory('aura'));

const lightningTestOptions = Schema.Struct({
  template: Schema.Literal('DefaultLightningTest'),
  testname: templateName,
  internal: Schema.Boolean
});
export type LightningTestOptions = TemplateOptions & typeof lightningTestOptions.Type;
export const LightningTestOptionsSchema = lightningTestOptions.pipe(
  withCustomTemplateName,
  withTemplateOptions,
  withOptionalInternal
);

const uiEmbeddingOptions = Schema.Struct({
  componentname: templateName,
  src: Schema.String.check(Schema.makeFilter(uiEmbeddingSrcError)),
  sandbox: Schema.String.check(Schema.makeFilter(uiEmbeddingSandboxError)),
  title: Schema.String.check(Schema.makeFilter(uiEmbeddingTitleError)),
  internal: Schema.Boolean
});
export type UIEmbeddingOptions = TemplateOptions & typeof uiEmbeddingOptions.Type;
export const UIEmbeddingOptionsSchema = uiEmbeddingOptions
  .pipe(withTemplateOptions, withOptionalInternal)
  .check(checkOutputDirectory('lwc'));

const visualforceComponentOptions = Schema.Struct({
  componentname: templateName,
  label: Schema.String,
  template: Schema.Literal('DefaultVFComponent')
});
export type VisualforceComponentOptions = TemplateOptions & typeof visualforceComponentOptions.Type;
export const VisualforceComponentOptionsSchema = visualforceComponentOptions.pipe(
  withCustomTemplateName,
  withTemplateOptions
);

const visualforcePageOptions = Schema.Struct({
  pagename: templateName,
  label: Schema.String,
  template: Schema.Literal('DefaultVFPage')
});
export type VisualforcePageOptions = TemplateOptions & typeof visualforcePageOptions.Type;
export const VisualforcePageOptionsSchema = visualforcePageOptions.pipe(withCustomTemplateName, withTemplateOptions);

export function staticResourceContentTypeError(contenttype: string): string | undefined {
  return extension(contenttype.toLowerCase()) ? undefined : nls.localize('InvalidMimeType');
}
const staticResourceOptions = Schema.Struct({
  resourcename: templateName,
  contenttype: Schema.String.check(Schema.makeFilter(staticResourceContentTypeError)),
  template: Schema.Literal('empty')
});
export type StaticResourceOptions = TemplateOptions & typeof staticResourceOptions.Type;
export const StaticResourceOptionsSchema = staticResourceOptions.pipe(
  withTemplateOptions,
  Schema.fieldsAssign({ template: Schema.optional(Schema.Unknown) })
);

export const UI_BUNDLE_FRAMEWORK_TEMPLATES = [
  { name: 'reactbasic', renderedFiles: ['package.json'] },
  { name: 'angularbasic', renderedFiles: ['package.json', 'angular.json'] },
  { name: 'vuebasic', renderedFiles: ['package.json'] }
] as const;
export const UI_BUNDLE_WEB_APP_TEMPLATE = { name: 'webappbasic', renderedFiles: [] } as const;
const uiBundleOptions = Schema.Struct({
  bundlename: templateName,
  template: Schema.String,
  masterlabel: Schema.optionalKey(Schema.String),
  internal: Schema.optionalKey(Schema.Boolean)
});
export type UIBundleOptions = TemplateOptions & typeof uiBundleOptions.Type;
export const UIBundleOptionsSchema = uiBundleOptions.pipe(
  withTemplateOptions,
  Schema.fieldsAssign({ template: templateName })
);

export function digitalExperienceSiteUrlPrefixError(prefix: string): string | undefined {
  // No hyphens or underscores; an empty prefix or one starting with a number is allowed.
  return /^[a-zA-Z0-9]*$/.test(prefix) ? undefined : nls.localize('AlphaNumericValidationError', 'url-path-prefix');
}
const digitalExperienceSiteOptions = Schema.Struct({
  template: templateName,
  sitename: Schema.String,
  urlpathprefix: Schema.String.check(Schema.makeFilter(digitalExperienceSiteUrlPrefixError)),
  adminemail: Schema.String
});
export type DigitalExperienceSiteOptions = TemplateOptions & typeof digitalExperienceSiteOptions.Type;
export const DigitalExperienceSiteOptionsSchema = digitalExperienceSiteOptions.pipe(withTemplateOptions);

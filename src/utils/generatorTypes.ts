/*
 * Copyright (c) 2026, salesforce.com, inc.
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
import type UIBundleGenerator from '../generators/uiBundleGenerator.js';
import type UIEmbeddingGenerator from '../generators/uiEmbeddingGenerator.js';
import type VisualforceComponentGenerator from '../generators/visualforceComponentGenerator.js';
import type VisualforcePageGenerator from '../generators/visualforcePageGenerator.js';
import { Effect, Schema } from 'effect';
import type * as nodeFs from 'node:fs';
import { DEFAULT_API_VERSION } from './constants.js';
import { templateNameError } from './createUtil.js';

export const makeTemplateOptionsSchema = (cwd?: string) =>
  Schema.Struct({
    apiversion: Schema.String.pipe(Schema.withDecodingDefault(Effect.succeed(DEFAULT_API_VERSION))).annotate({
      description: 'API version for generated metadata.',
      default: DEFAULT_API_VERSION
    }),
    outputdir: Schema.String.pipe(Schema.withDecodingDefault(Effect.sync(() => cwd ?? process.cwd()))).annotate({
      description: 'Output directory. Defaults to the generator working directory.'
    })
  });

const templateOptions = makeTemplateOptionsSchema();
export type TemplateOptions = typeof templateOptions.Encoded;

export const withTemplateOptions: ReturnType<typeof Schema.fieldsAssign<typeof templateOptions.fields>> =
  Schema.fieldsAssign(templateOptions.fields);
export const templateName = Schema.String.check(Schema.makeFilter(templateNameError));
export const validatedOptions = Symbol('validatedOptions');

export type GeneratorClass<TOptions extends TemplateOptions> = new (
  options: TOptions,
  context?: GeneratorContext,
  cwd?: string,
  validated?: typeof validatedOptions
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
 * - generator class file should default export a generator class extending BaseGenerator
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

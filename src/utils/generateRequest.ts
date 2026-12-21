/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Effect, Match, Record, Schema } from 'effect';
import * as path from 'node:path';
import { FlexipageOptionsSchema, selectFlexipageOptionsSchema } from './flexipageOptions.js';
import { makeTemplateOptionsSchema } from './generatorTypes.js';
import { LightningOutOptionsSchema, selectLightningOutOptionsSchema } from './lightningOut.js';
import { ComputeAppOptionsSchema, ProjectOptionsSchema, selectProjectOptionsSchema } from './projectOptions.js';
import {
  AnalyticsTemplateOptionsSchema,
  ApexClassOptionsSchema,
  ApexTriggerOptionsSchema,
  DigitalExperienceSiteOptionsSchema,
  LightningAppOptionsSchema,
  LightningComponentOptionsSchema,
  LightningEventOptionsSchema,
  LightningInterfaceOptionsSchema,
  LightningTestOptionsSchema,
  StaticResourceOptionsSchema,
  UIBundleOptionsSchema,
  UIEmbeddingOptionsSchema,
  VisualforceComponentOptionsSchema,
  VisualforcePageOptionsSchema,
  selectApexClassOptionsSchema
} from './simpleGeneratorOptions.js';
import { TemplateTypeSchema, type TemplateType } from './templateType.js';

// The legacy create API accepts the template type and options independently.
const createRequestSchema = Schema.Struct({
  templateType: Schema.String,
  options: makeTemplateOptionsSchema(),
  customTemplatesRootPathOrGitRepo: Schema.optional(Schema.String)
});

export type CreateRequest = typeof createRequestSchema.Encoded;

const generateRequestBranch = <const T extends TemplateType, const Options extends Schema.Top>(
  templateType: T,
  options: Options
) =>
  Schema.Struct({
    ...createRequestSchema.fields,
    templateType: Schema.Literal(templateType),
    options
  });

const generateRequestSchema = Schema.Union([
  generateRequestBranch('AnalyticsTemplate', AnalyticsTemplateOptionsSchema),
  generateRequestBranch('ApexClass', ApexClassOptionsSchema),
  generateRequestBranch('ApexTrigger', ApexTriggerOptionsSchema),
  generateRequestBranch('Flexipage', FlexipageOptionsSchema),
  generateRequestBranch('LightningApp', LightningAppOptionsSchema),
  generateRequestBranch('LightningComponent', LightningComponentOptionsSchema),
  generateRequestBranch('LightningEvent', LightningEventOptionsSchema),
  generateRequestBranch('LightningInterface', LightningInterfaceOptionsSchema),
  generateRequestBranch('LightningTest', LightningTestOptionsSchema),
  generateRequestBranch('DigitalExperienceSite', DigitalExperienceSiteOptionsSchema),
  generateRequestBranch('UIEmbedding', UIEmbeddingOptionsSchema),
  generateRequestBranch('LightningOut', LightningOutOptionsSchema),
  generateRequestBranch('Project', ProjectOptionsSchema),
  generateRequestBranch('VisualforceComponent', VisualforceComponentOptionsSchema),
  generateRequestBranch('VisualforcePage', VisualforcePageOptionsSchema),
  generateRequestBranch('StaticResource', StaticResourceOptionsSchema),
  generateRequestBranch('UIBundle', UIBundleOptionsSchema),
  generateRequestBranch('ComputeApp', ComputeAppOptionsSchema)
]).pipe(Schema.toTaggedUnion('templateType'));

export type GenerateRequest = Schema.Codec.Encoded<typeof generateRequestSchema>;

const requestWithOptions = Schema.Struct({
  templateType: Schema.String,
  options: Schema.Record(Schema.String, Schema.Unknown)
});
export const decodeGenerateRequest = Effect.fnUntraced(function* (input: unknown, cwd?: string) {
  const request = Match.value(input).pipe(
    Match.when(Schema.is(requestWithOptions), (inputWithOptions) => {
      // v66 treated these null values as absent before validating generator options.
      const nullishFields = [
        'apiversion',
        'outputdir',
        ...(inputWithOptions.templateType === 'LightningOut' ? ['site', 'access', 'hostDomains', 'components'] : [])
      ];
      const options = Record.filter(
        inputWithOptions.options,
        (value, key) => value !== undefined && (value !== null || !nullishFields.includes(key))
      );
      if (cwd === undefined) {
        return { ...inputWithOptions, options };
      }
      const outputdir = options.outputdir;
      return {
        ...inputWithOptions,
        options: {
          ...options,
          outputdir: typeof outputdir === 'string' ? path.resolve(cwd, outputdir) : (outputdir ?? cwd)
        }
      };
    }),
    Match.orElse(() => input)
  );
  // Validate the discriminator first so a missing or invalid value is reported at templateType.
  const { templateType } = yield* Schema.decodeUnknownEffect(Schema.Struct({ templateType: TemplateTypeSchema }))(
    request
  );
  const parseOptions = { errors: 'all', onExcessProperty: 'ignore' } as const;
  if (templateType === 'LightningOut') {
    const options = selectLightningOutOptionsSchema(request);
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  if (templateType === 'ApexClass') {
    const options = selectApexClassOptionsSchema(request);
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  if (templateType === 'Flexipage') {
    const options = selectFlexipageOptionsSchema(request);
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  if (templateType === 'Project') {
    const options = selectProjectOptionsSchema(request);
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  const branch = Match.value<TemplateType>(templateType).pipe(
    Match.when(Match.is(...generateRequestSchema.discriminants), (type) => generateRequestSchema.cases[type]),
    Match.exhaustive
  );
  return yield* Schema.decodeUnknownEffect(branch, parseOptions)(request);
});

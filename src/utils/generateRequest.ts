/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Effect, Match, Schema } from 'effect';
import { FlexipageOptionsSchema, selectFlexipageOptionsSchema } from './flexipageOptions.js';
import { LightningOutOptionsSchema, selectLightningOutOptionsSchema } from './lightningOut.js';
import { ComputeAppOptionsSchema, ProjectOptionsSchema } from './projectOptions.js';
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

const generateRequestBranch = <const T extends TemplateType, const Options extends Schema.Top>(
  templateType: T,
  options: Options
) =>
  Schema.Struct({
    templateType: Schema.Literal(templateType),
    options,
    customTemplatesRootPathOrGitRepo: Schema.optional(Schema.String)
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

export const decodeGenerateRequest = Effect.fnUntraced(function* (request: unknown) {
  // Validate the discriminator first so a missing or invalid value is reported at templateType.
  const { templateType } = yield* Schema.decodeUnknownEffect(Schema.Struct({ templateType: TemplateTypeSchema }))(
    request
  );
  const parseOptions = { errors: 'all', onExcessProperty: 'error' } as const;
  if (templateType === 'LightningOut') {
    const options = yield* selectLightningOutOptionsSchema(request);
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  if (templateType === 'ApexClass') {
    const options = selectApexClassOptionsSchema(request);
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  if (templateType === 'Flexipage') {
    const options = yield* selectFlexipageOptionsSchema(request);
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  const branch = Match.value<TemplateType>(templateType).pipe(
    Match.when(Match.is(...generateRequestSchema.discriminants), (type) => generateRequestSchema.cases[type]),
    Match.exhaustive
  );
  return yield* Schema.decodeUnknownEffect(branch, parseOptions)(request);
});

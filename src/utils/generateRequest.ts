/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Effect, Match, Schema } from 'effect';
import { FlexipageOptionsSchema } from './flexipageOptions.js';
import { TemplateType } from './generatorTypes.js';
import { LightningOutOptionsSchema, selectLightningOutOptionsSchema } from './lightningOut.js';
import { makeComputeAppOptionsSchema, makeProjectOptionsSchema } from './projectOptions.js';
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
    generateRequestBranch(TemplateType.AnalyticsTemplate, AnalyticsTemplateOptionsSchema),
    generateRequestBranch(TemplateType.ApexClass, ApexClassOptionsSchema),
    generateRequestBranch(TemplateType.ApexTrigger, ApexTriggerOptionsSchema),
    generateRequestBranch(TemplateType.Flexipage, FlexipageOptionsSchema),
    generateRequestBranch(TemplateType.LightningApp, LightningAppOptionsSchema),
    generateRequestBranch(TemplateType.LightningComponent, LightningComponentOptionsSchema),
    generateRequestBranch(TemplateType.LightningEvent, LightningEventOptionsSchema),
    generateRequestBranch(TemplateType.LightningInterface, LightningInterfaceOptionsSchema),
    generateRequestBranch(TemplateType.LightningTest, LightningTestOptionsSchema),
    generateRequestBranch(TemplateType.DigitalExperienceSite, DigitalExperienceSiteOptionsSchema),
    generateRequestBranch(TemplateType.UIEmbedding, UIEmbeddingOptionsSchema),
    generateRequestBranch(TemplateType.LightningOut, LightningOutOptionsSchema),
    generateRequestBranch(TemplateType.Project, makeProjectOptionsSchema()),
    generateRequestBranch(TemplateType.VisualforceComponent, VisualforceComponentOptionsSchema),
    generateRequestBranch(TemplateType.VisualforcePage, VisualforcePageOptionsSchema),
    generateRequestBranch(TemplateType.StaticResource, StaticResourceOptionsSchema),
    generateRequestBranch(TemplateType.UIBundle, UIBundleOptionsSchema),
    generateRequestBranch(TemplateType.ComputeApp, makeComputeAppOptionsSchema())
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
    const options = yield* selectLightningOutOptionsSchema(request);
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  if (templateType === TemplateType.ApexClass) {
    const options = selectApexClassOptionsSchema(request);
    return yield* Schema.decodeUnknownEffect(generateRequestBranch(templateType, options), parseOptions)(request);
  }
  const branch = Match.value<TemplateType>(templateType).pipe(
    Match.when(Match.is(...schema.discriminants), (type) => schema.cases[type]),
    Match.exhaustive
  );
  return yield* Schema.decodeUnknownEffect(branch, parseOptions)(request);
});

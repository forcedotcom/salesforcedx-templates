/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import type { TemplateType as LegacyTemplateType } from './generatorTypes.js';
import { Schema } from 'effect';

export const TemplateTypeSchema = Schema.Literals([
  'AnalyticsTemplate',
  'ApexClass',
  'ApexTrigger',
  'Flexipage',
  'LightningApp',
  'LightningComponent',
  'LightningEvent',
  'LightningInterface',
  'LightningTest',
  'DigitalExperienceSite',
  'UIEmbedding',
  'LightningOut',
  'Project',
  'VisualforceComponent',
  'VisualforcePage',
  'StaticResource',
  'UIBundle',
  'ComputeApp'
] satisfies readonly (keyof typeof LegacyTemplateType)[]);

export type TemplateType = typeof TemplateTypeSchema.Type;

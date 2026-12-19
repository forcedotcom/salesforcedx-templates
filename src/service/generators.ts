/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import AnalyticsTemplateGenerator from '../generators/analyticsTemplateGenerator.js';
import ApexClassGenerator from '../generators/apexClassGenerator.js';
import ApexTriggerGenerator from '../generators/apexTriggerGenerator.js';
import ComputeAppGenerator from '../generators/computeAppGenerator.js';
import DigitalExperienceSiteGenerator from '../generators/digitalExperienceSiteGenerator.js';
import FlexipageGenerator from '../generators/flexipageGenerator.js';
import LightningAppGenerator from '../generators/lightningAppGenerator.js';
import LightningComponentGenerator from '../generators/lightningComponentGenerator.js';
import LightningEventGenerator from '../generators/lightningEventGenerator.js';
import LightningInterfaceGenerator from '../generators/lightningInterfaceGenerator.js';
import LightningOutGenerator from '../generators/lightningOutGenerator.js';
import LightningTestGenerator from '../generators/lightningTestGenerator.js';
import ProjectGenerator from '../generators/projectGenerator.js';
import StaticResourceGenerator from '../generators/staticResourceGenerator.js';
import UIBundleGenerator from '../generators/uiBundleGenerator.js';
import UIEmbeddingGenerator from '../generators/uiEmbeddingGenerator.js';
import VisualforceComponentGenerator from '../generators/visualforceComponentGenerator.js';
import VisualforcePageGenerator from '../generators/visualforcePageGenerator.js';
import { nls } from '../i18n/index.js';
import { TemplateType, type GeneratorClass, type TemplateOptions } from '../utils/generatorTypes.js';

export const generators = new Map<TemplateType, GeneratorClass<any>>([
  [TemplateType.AnalyticsTemplate, AnalyticsTemplateGenerator],
  [TemplateType.ApexClass, ApexClassGenerator],
  [TemplateType.ApexTrigger, ApexTriggerGenerator],
  [TemplateType.Flexipage, FlexipageGenerator],
  [TemplateType.LightningApp, LightningAppGenerator],
  [TemplateType.LightningComponent, LightningComponentGenerator],
  [TemplateType.LightningEvent, LightningEventGenerator],
  [TemplateType.LightningInterface, LightningInterfaceGenerator],
  [TemplateType.LightningTest, LightningTestGenerator],
  [TemplateType.DigitalExperienceSite, DigitalExperienceSiteGenerator],
  [TemplateType.UIEmbedding, UIEmbeddingGenerator],
  [TemplateType.LightningOut, LightningOutGenerator],
  [TemplateType.Project, ProjectGenerator],
  [TemplateType.StaticResource, StaticResourceGenerator],
  [TemplateType.VisualforceComponent, VisualforceComponentGenerator],
  [TemplateType.VisualforcePage, VisualforcePageGenerator],
  [TemplateType.UIBundle, UIBundleGenerator],
  [TemplateType.ComputeApp, ComputeAppGenerator]
]);

export function importGenerator<TOptions extends TemplateOptions>(
  templateType: TemplateType
): GeneratorClass<TOptions> {
  const generator = generators.get(templateType);
  if (!generator) {
    throw new Error(nls.localize('templateTypeNotFound'));
  }
  return generator;
}

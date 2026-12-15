/*
 * Copyright (c) 2020, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

export { generators, TemplateService } from './service/templateService.js';
export { nls, type MessageKey } from './i18n/index.js';
export { validateCustomTemplate } from './generators/baseGenerator.js';
export { TemplateType } from './utils/types.js';
export type {
  AnalyticsTemplateOptions,
  ApexClassOptions,
  ApexTriggerOptions,
  ComputeAppOptions,
  CreateOutput,
  DigitalExperienceSiteOptions,
  FlexipageOptions,
  GeneratorClass,
  GeneratorContext,
  Generators,
  LightningAppOptions,
  LightningComponentOptions,
  LightningEventOptions,
  LightningInterfaceOptions,
  LightningOutAccess,
  LightningOutEcaOptions,
  LightningOutGeneratorOptions,
  LightningOutGuestOptions,
  LightningOutOptions,
  LightningTestOptions,
  ProjectOptions,
  StaticResourceOptions,
  TemplateOptions,
  UIBundleOptions,
  UIEmbeddingOptions,
  VisualforceComponentOptions,
  VisualforcePageOptions
} from './utils/types.js';
export { CreateUtil } from './utils/createUtil.js';
export {
  UI_EMBEDDING_SANDBOX_TOKENS,
  isAllowedUIEmbeddingSrcUrl,
  type UIEmbeddingSandboxToken
} from './utils/uiEmbedding.js';
export {
  LIGHTNING_OUT_RUNTIMES,
  LIGHTNING_OUT_ACCESS_MODES,
  checkDeveloperName,
  isValidComponentRef,
  normalizeHostDomains,
  originToFileToken,
  type LightningOutRuntime,
  type NormalizedHostDomains
} from './utils/lightningOut.js';
export {
  PROJECT_TEMPLATES,
  COMPUTE_LANGUAGES,
  type ComputeLanguage,
  type ProjectTemplate
} from './utils/projectTemplates.js';

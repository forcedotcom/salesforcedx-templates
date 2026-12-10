/*
 * Copyright (c) 2019, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import type { LIGHTNING_OUT_ACCESS_MODES } from './lightningOut.js';
import type * as nodeFs from 'node:fs';
import AnalyticsTemplateGenerator from '../generators/analyticsTemplateGenerator.js';
import ApexClassGenerator from '../generators/apexClassGenerator.js';
import ApexTriggerGenerator from '../generators/apexTriggerGenerator.js';
import { type BaseGenerator } from '../generators/baseGenerator.js';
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
import { type ComputeLanguage, type ProjectTemplate } from './projectTemplates.js';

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

export type CreateOutput = {
  outputDir: string;
  created: string[];
  rawOutput: string;
};

/**
 * Template Options
 * If not supplied, the apiversion and outputdir use default values.
 */
export interface TemplateOptions {
  apiversion?: string;
  outputdir?: string;
}

export interface AnalyticsTemplateOptions extends TemplateOptions {
  templatename: string;
}

type ApexClassBaseOptions = TemplateOptions & { classname: string };

type NonBatchableApexClassOptions = ApexClassBaseOptions & {
  template:
    'DefaultApexClass' | 'BasicUnitTest' | 'ApexUnitTest' | 'ApexException' | 'InboundEmailService' | 'Queueable';
  sobjecttype?: never;
};

type BatchableApexClassOptions = ApexClassBaseOptions & {
  template: 'Batchable';
  sobjecttype?: string;
};

export type ApexClassOptions = NonBatchableApexClassOptions | BatchableApexClassOptions;

type ApexTriggerEvent =
  | 'before insert'
  | 'before update'
  | 'before delete'
  | 'after insert'
  | 'after update'
  | 'after delete'
  | 'after undelete';

export interface ApexTriggerOptions extends TemplateOptions {
  triggername: string;
  triggerevents: ApexTriggerEvent[];
  sobject: string;
  template: 'ApexTrigger';
}

export interface LightningAppOptions extends TemplateOptions {
  appname: string;
  template: 'DefaultLightningApp';
  internal: boolean;
}

export interface LightningComponentOptions extends TemplateOptions {
  componentname: string;
  template: 'default' | 'analyticsDashboard' | 'analyticsDashboardWithStep' | 'typeScript';
  type: 'aura' | 'lwc';
  internal: boolean;
}

export interface LightningEventOptions extends TemplateOptions {
  eventname: string;
  template: 'DefaultLightningEvt';
  internal: boolean;
}

export interface LightningInterfaceOptions extends TemplateOptions {
  interfacename: string;
  template: 'DefaultLightningIntf';
  internal: boolean;
}

export interface LightningTestOptions extends TemplateOptions {
  template: 'DefaultLightningTest';
  testname: string;
  internal: boolean;
}

export interface UIEmbeddingOptions extends TemplateOptions {
  componentname: string;
  src: string;
  sandbox: string;
  title: string;
  internal: boolean;
}

export interface LightningOutEcaOptions {
  /** ECA DeveloperName (≤ 80 chars). */
  name: string;
  /** Required contact email. */
  contactEmail: string;
  /** Required absolute https callback/redirect URL. */
  callbackUrl: string;
}

/** 'guest' | 'authenticated' — derived from the runtime list so the two cannot drift. */
export type LightningOutAccess = (typeof LIGHTNING_OUT_ACCESS_MODES)[number];

interface LightningOutBaseOptions extends TemplateOptions {
  /** LightningOutApp DeveloperName AND <applicationName> value (≤ 64 chars). */
  appName: string;
  /** Optional component references exposed by the app (LWC "c/x" or Aura "c:X"). */
  components?: string[];
  /**
   * CLWR only. Experience site (Network) name, emitted as <sites><siteName>.
   * Deployable at API 69.0+; the caller owns any API-version policy.
   * Omitting it for CLWR writes no <sites>, and deploying that file at API 69.0+ removes the app's
   * existing site link (including one made in Setup), so callers should require it for CLWR.
   */
  site?: string;
}

/** Authenticated Lightning Out options; required fields preserve the existing public contract. */
export interface LightningOutOptions extends LightningOutBaseOptions {
  /** LWR_CORE or CLWR. */
  runtime: 'LWR_CORE' | 'CLWR';
  /** Required explicit http(s) origins for external host pages that embed the app. */
  hostDomains: string[];
  /** Required External Client Application (OAuth) settings. */
  eca: LightningOutEcaOptions;
  /** CLWR only. 'authenticated' (default); LWR_CORE is always authenticated. */
  access?: LightningOutAccess;
}

/** CLWR guest options; ECA and host domains are optional, and only the app file is emitted. */
export interface LightningOutGuestOptions extends LightningOutBaseOptions {
  runtime: 'CLWR';
  access: Extract<LightningOutAccess, 'guest'>;
  /** Optional explicit http(s) embed origins; when supplied, they populate <allowedDomains>. */
  hostDomains?: string[];
  /** Ignored for guest access; no ECA files are emitted. */
  eca?: LightningOutEcaOptions;
}

export type LightningOutGeneratorOptions = LightningOutOptions | LightningOutGuestOptions;

export interface ProjectOptions extends TemplateOptions {
  projectname: string;
  defaultpackagedir: string;
  /**
   * namespace
   * Note that namespace is a reserved keyword for yeoman generator
   */
  ns: string;
  template: ProjectTemplate;
  manifest: boolean;
  loginurl: string;
  lwcLanguage?: 'javascript' | 'typescript';
  /**
   * Language of the starter app. Required when template is 'compute'; ignored otherwise.
   */
  computeLanguage?: ComputeLanguage;
  /**
   * Contact email for the compute app's External Client App. When set with the 'compute' template, the
   * External Client App metadata that AppLink callouts need is also generated; ignored otherwise.
   */
  computeContactEmail?: string;
}

export interface ComputeAppOptions extends TemplateOptions {
  /** Name of the compute app. Also the folder name and the name of its External Client App. */
  appname: string;
  /** Language of the starter app. */
  computeLanguage: ComputeLanguage;
  /**
   * Contact email for the app's External Client App. When set, the External Client App metadata that
   * AppLink callouts need is also generated, next to the computeApps folder.
   */
  computeContactEmail?: string;
}

export interface VisualforceComponentOptions extends TemplateOptions {
  componentname: string;
  label: string;
  template: 'DefaultVFComponent';
}

export interface VisualforcePageOptions extends TemplateOptions {
  pagename: string;
  label: string;
  template: 'DefaultVFPage';
}

export interface StaticResourceOptions extends TemplateOptions {
  resourcename: string;
  contenttype: string;
  template: 'empty';
}

export interface UIBundleOptions extends TemplateOptions {
  bundlename: string;
  template: string;
  masterlabel?: string;
  internal?: boolean;
}

export interface FlexipageOptions extends TemplateOptions {
  flexipagename: string;
  template: 'RecordPage' | 'AppPage' | 'HomePage';
  flexipageTemplatesGitRepo?: string; // Optional - uses local templates if not provided
  forceLoadingRemoteRepo?: boolean;
  masterlabel?: string;
  description?: string;
  internal?: boolean;
  // RecordPage specific options
  entityName?: string; // Required for RecordPage (e.g., 'Account', 'Rental_Property__c')
  primaryField?: string; // Single primary field for dynamic highlights (e.g., 'Name')
  secondaryFields?: string[]; // Secondary fields for dynamic highlights (e.g., ['Industry', 'AnnualRevenue'])
  detailFields?: string[]; // Fields to display in the Details tab field section (e.g., ['Name', 'Phone', 'Industry'])
}

export interface DigitalExperienceSiteOptions extends TemplateOptions {
  template: string;
  sitename: string;
  urlpathprefix: string;
  adminemail: string;
}

/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import assert from 'node:assert/strict';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { generators, TemplateType } from '../../src/index.js';

describe('direct generator construction', () => {
  it.each([
    {
      type: TemplateType.AnalyticsTemplate,
      field: 'templatename',
      options: { outputdir: path.join(process.cwd(), 'waveTemplates') }
    },
    { type: TemplateType.ApexClass, field: 'classname', options: { template: 'DefaultApexClass' } },
    { type: TemplateType.ApexTrigger, field: 'triggername', options: { template: 'ApexTrigger' } },
    { type: TemplateType.LightningApp, field: 'appname', options: { template: 'DefaultLightningApp', internal: true } },
    {
      type: TemplateType.LightningComponent,
      field: 'componentname',
      options: { template: 'default', type: 'lwc', internal: true }
    },
    {
      type: TemplateType.LightningEvent,
      field: 'eventname',
      options: { template: 'DefaultLightningEvt', internal: true }
    },
    {
      type: TemplateType.LightningInterface,
      field: 'interfacename',
      options: { template: 'DefaultLightningIntf', internal: true }
    },
    { type: TemplateType.LightningTest, field: 'testname', options: { template: 'DefaultLightningTest' } },
    { type: TemplateType.StaticResource, field: 'resourcename', options: { contenttype: 'text/plain' } },
    {
      type: TemplateType.VisualforceComponent,
      field: 'componentname',
      options: { template: 'DefaultVFComponent' }
    },
    { type: TemplateType.VisualforcePage, field: 'pagename', options: { template: 'DefaultVFPage' } }
  ])('validates the name for template type $type', ({ type, field, options }) => {
    const Generator = generators.get(type);
    assert(Generator);
    expect(() => new Generator({ ...options, [field]: 'Example' })).not.toThrow();
    expect(() => new Generator({ ...options, [field]: 'bad name' })).toThrow();
  });

  it.each([
    { type: TemplateType.AnalyticsTemplate, options: { templatename: 'Example' } },
    { type: TemplateType.LightningApp, options: { appname: 'Example', template: 'DefaultLightningApp' } },
    { type: TemplateType.LightningEvent, options: { eventname: 'Example', template: 'DefaultLightningEvt' } },
    { type: TemplateType.LightningInterface, options: { interfacename: 'Example', template: 'DefaultLightningIntf' } },
    {
      type: TemplateType.LightningComponent,
      options: { componentname: 'Example', template: 'default', type: 'aura' }
    },
    {
      type: TemplateType.LightningComponent,
      options: { componentname: 'Example', template: 'default', type: 'lwc' }
    }
  ])('validates the output directory for template type $type', ({ type, options }) => {
    const Generator = generators.get(type);
    assert(Generator);
    expect(() => new Generator({ ...options, outputdir: path.join(process.cwd(), 'other') })).toThrow();
  });

  it('validates project and compute options directly', () => {
    const Project = generators.get(TemplateType.Project);
    const ComputeApp = generators.get(TemplateType.ComputeApp);
    assert(Project);
    assert(ComputeApp);
    const project = { projectname: 'Example', template: 'compute', defaultpackagedir: 'force-app' };
    expect(() => new Project(project)).toThrow('computeLanguage');
    expect(() => new Project({ ...project, computeLanguage: 'node', computeContactEmail: 'bad' })).toThrow(
      'Invalid computeContactEmail'
    );
    expect(() => new Project({ ...project, computeLanguage: 'node' })).not.toThrow();
    expect(() => new ComputeApp({ appname: 'Example', computeLanguage: 'bad' })).toThrow('computeLanguage');
    expect(() => new ComputeApp({ appname: 'Example', computeLanguage: 'node', computeContactEmail: 'bad' })).toThrow(
      'Invalid computeContactEmail'
    );
    expect(() => new ComputeApp({ appname: 'Example', computeLanguage: 'node' })).not.toThrow();
  });
});

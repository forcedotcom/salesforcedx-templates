/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import {
  type ApexClassOptions,
  type ComputeAppOptions,
  type CreateOutput,
  type FlexipageOptions,
  generators,
  type LightningOutOptions,
  nls,
  type ProjectOptions,
  TemplateService,
  TemplateType
} from '@salesforce/templates';
import {
  create,
  CustomTemplateValidationError,
  generate,
  type GenerateRequest,
  TemplateCreateError,
  TemplateTypeSchema,
  type TemplateType as EffectTemplateType,
  validateCustomTemplate
} from '@salesforce/templates/effect';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import * as SchemaIssue from 'effect/SchemaIssue';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { DEFAULT_API_VERSION } from '../src/utils/constants.js';
import { FlexipageOptionsSchema } from '../src/utils/flexipageOptions.js';
import { decodeGenerateRequest } from '../src/utils/generateRequest.js';

const apexClassOptions: ApexClassOptions = { template: 'DefaultApexClass', classname: 'Example' };

const issuePaths = (error: Schema.SchemaError | TemplateCreateError) => {
  assert(error instanceof Schema.SchemaError);
  return SchemaIssue.makeFormatterStandardSchemaV1()(error.issue).issues.map(({ path: issuePath }) => issuePath);
};

describe('public template entry points', () => {
  let cwd: string;

  beforeEach(async () => {
    cwd = await mkdtemp(path.join(tmpdir(), 'templates-effect-'));
  });

  afterEach(async () => {
    await rm(cwd, { recursive: true, force: true });
  });

  it('exposes string template types corresponding to every legacy generator', () => {
    expectTypeOf<EffectTemplateType>().toEqualTypeOf<typeof TemplateTypeSchema.Type>();
    expect([...TemplateTypeSchema.literals].sort()).toEqual(
      Object.keys(TemplateType)
        .filter((key) => Number.isNaN(Number(key)))
        .sort()
    );
    for (const templateType of TemplateTypeSchema.literals) {
      expect(generators.has(TemplateType[templateType])).toBe(true);
    }
    expect(Schema.is(TemplateTypeSchema)('ApexClass')).toBe(true);
    expect(Schema.is(TemplateTypeSchema)(TemplateType.ApexClass)).toBe(false);
    expect(Schema.is(TemplateTypeSchema)('Invalid')).toBe(false);
  });

  it('keeps generator input arrays readonly and project/compute fields writable', () => {
    expectTypeOf<FlexipageOptions['secondaryFields']>().toEqualTypeOf<readonly string[] | undefined>();
    expectTypeOf<LightningOutOptions['hostDomains']>().toEqualTypeOf<readonly string[]>();

    const project: ProjectOptions = {
      projectname: 'Example',
      defaultpackagedir: 'force-app',
      ns: '',
      template: 'standard',
      manifest: false,
      loginurl: 'https://login.salesforce.com'
    };
    project.lwcLanguage = 'typescript';
    project.computeLanguage = 'node';
    project.computeContactEmail = 'a@b.test';
    const compute: ComputeAppOptions = { appname: 'Example', computeLanguage: 'node' };
    compute.computeContactEmail = 'a@b.test';
    expect(project.computeContactEmail).toBe(compute.computeContactEmail);
  });

  it('rejects invalid template types in create without looking up a generator', async () => {
    const getGenerator = vi.spyOn(generators, 'get');
    // @ts-expect-error JavaScript callers can pass legacy numbers to the Effect API.
    const program = create(TemplateType.ApexClass, apexClassOptions, { cwd });
    const error = await Effect.runPromise(Effect.flip(program));
    expect(error).toBeInstanceOf(TemplateCreateError);
    expect(error.cause).toBeInstanceOf(Schema.SchemaError);
    expect(getGenerator).not.toHaveBeenCalled();
  });

  it('creates the same files through the Promise and Effect APIs', async () => {
    const promiseCwd = path.join(cwd, 'promise');
    const effectCwd = path.join(cwd, 'effect');
    const context = { templatesRootPath: fileURLToPath(new URL('../src/templates', import.meta.url)) };
    const program = create('ApexClass', apexClassOptions, { cwd: effectCwd, context });
    expectTypeOf(program).toEqualTypeOf<Effect.Effect<CreateOutput, TemplateCreateError>>();
    expect(existsSync(effectCwd)).toBe(false);

    const promise = new TemplateService(promiseCwd, context).create(TemplateType.ApexClass, apexClassOptions);
    expectTypeOf(promise).toEqualTypeOf<Promise<CreateOutput>>();
    expect(promise).toBeInstanceOf(Promise);

    const promiseOutput = await promise;
    const effectOutput = await Effect.runPromise(program);
    expect(effectOutput.outputDir).toBe(effectCwd);
    expect(effectOutput.created).toEqual(promiseOutput.created);
    expect(effectOutput.created).toEqual(['Example.cls', 'Example.cls-meta.xml']);
    for (const name of effectOutput.created) {
      expect(await readFile(path.join(effectCwd, name), 'utf8')).toBe(
        await readFile(path.join(promiseCwd, name), 'utf8')
      );
    }
  });

  it('captures synchronous generator setup errors in the Effect error channel', async () => {
    const program = create('ApexClass', { ...apexClassOptions, classname: 'Invalid Name' }, { cwd });
    const error = await Effect.runPromise(Effect.flip(program));
    expect(error).toBeInstanceOf(TemplateCreateError);
    expect(error.cause).toEqual(new Error('Name must contain only alphanumeric characters.'));
  });

  it('captures rejected generation in the Effect error channel', async () => {
    const customTemplatesRootPathOrGitRepo = path.join('test', 'fixtures', 'missing-custom-templates');
    const program = create('ApexClass', apexClassOptions, { cwd, customTemplatesRootPathOrGitRepo });
    const error = await Effect.runPromise(Effect.flip(program));
    expect(error).toBeInstanceOf(TemplateCreateError);
    expect(error.cause).toEqual(
      new Error(nls.localize('localCustomTemplateDoNotExist', customTemplatesRootPathOrGitRepo))
    );
  });

  it('validates custom templates in the Effect error channel', () => {
    const valid = validateCustomTemplate('<%= apiName %>', 'custom.cls');
    expectTypeOf(valid).toEqualTypeOf<Effect.Effect<void, CustomTemplateValidationError>>();
    expect(Effect.runSync(valid)).toBeUndefined();

    const invalid = validateCustomTemplate('<% while (false) {} %>', 'custom.cls');
    const error = Effect.runSync(Effect.flip(invalid));
    expect(error).toBeInstanceOf(CustomTemplateValidationError);
    expect(error.cause).toEqual(
      new Error('Custom template "custom.cls" contains disallowed code in scriptlet tag: while (false) {}')
    );
  });

  describe('generate', () => {
    it('decodes default API version and output directory', async () => {
      const request = await Effect.runPromise(
        decodeGenerateRequest({ templateType: 'ApexClass', options: apexClassOptions })
      );
      expect(request.options.apiversion).toBe(DEFAULT_API_VERSION);
      expect(request.options.outputdir).toBe(process.cwd());
    });

    it('infers requests and generates lazily with the default built-in directory', async () => {
      const outputdir = path.join(cwd, 'generated');
      const request = {
        templateType: 'LightningOut',
        options: {
          runtime: 'CLWR',
          access: 'guest',
          appName: 'Example',
          hostDomains: ['https://EXAMPLE.com/'],
          outputdir
        }
      } satisfies GenerateRequest;
      const getGenerator = vi.spyOn(generators, 'get');
      const program = generate(request);
      expectTypeOf(request.options.access).toEqualTypeOf<'guest'>();
      expectTypeOf(program).toEqualTypeOf<Effect.Effect<CreateOutput, Schema.SchemaError | TemplateCreateError>>();
      expect(getGenerator).not.toHaveBeenCalled();
      expect(await readdir(cwd)).toEqual([]);

      const output = await Effect.runPromise(program);
      expect(getGenerator).toHaveBeenCalledExactlyOnceWith(TemplateType.LightningOut);
      expect(output.outputDir).toBe(outputdir);
      expect(await readdir(outputdir)).toEqual(['lightningOutApps']);
      expect(await readdir(path.join(outputdir, 'lightningOutApps'))).toEqual(['Example.lightningOutApp-meta.xml']);
      expect(
        await readFile(path.join(outputdir, 'lightningOutApps', 'Example.lightningOutApp-meta.xml'), 'utf8')
      ).toContain('<hostDomain>https://example.com</hostDomain>');
    });

    it('does not validate ignored guest ECA email or callback URL', async () => {
      const output = await Effect.runPromise(
        generate({
          templateType: 'LightningOut',
          options: {
            runtime: 'CLWR',
            access: 'guest',
            appName: 'Example',
            eca: { name: 'Example', contactEmail: 'invalid', callbackUrl: 'http://example.com' },
            outputdir: cwd
          }
        })
      );
      expect(output.created).toHaveLength(1);
    });

    it('rejects mismatched template/options pairs before looking up a generator or writing files', async () => {
      const getGenerator = vi.spyOn(generators, 'get');
      // @ts-expect-error Apex class options do not belong to an Apex trigger request.
      const program = generate({
        templateType: 'ApexTrigger',
        options: { ...apexClassOptions, outputdir: path.join(cwd, 'generated') }
      });
      const error = await Effect.runPromise(Effect.flip(program));
      expect(issuePaths(error)).toEqual([
        ['options', 'classname'],
        ['options', 'triggername'],
        ['options', 'triggerevents'],
        ['options', 'sobject']
      ]);
      expect(getGenerator).not.toHaveBeenCalled();
      expect(await readdir(cwd)).toEqual([]);
    });

    it('collects errors and rejects excess properties at every level of the selected branch', async () => {
      const getGenerator = vi.spyOn(generators, 'get');
      const request = {
        templateType: 'LightningOut',
        options: {
          runtime: 'LWR_CORE',
          appName: 'Invalid Name',
          outputdir: path.join(cwd, 'generated'),
          hostDomains: [false],
          eca: { name: 'Example', contactEmail: 23, callbackUrl: false, extra: true }
        },
        unexpected: true
      };
      // @ts-expect-error Exercise input from JavaScript with invalid field types.
      const error = await Effect.runPromise(Effect.flip(generate(request)));
      expect(issuePaths(error)).toEqual([
        ['unexpected'],
        ['options', 'hostDomains', 0],
        ['options', 'eca', 'extra'],
        ['options', 'eca', 'contactEmail'],
        ['options', 'eca', 'callbackUrl'],
        ['options', 'appName']
      ]);
      expect(getGenerator).not.toHaveBeenCalled();
      expect(await readdir(cwd)).toEqual([]);
    });

    it.each([
      {
        request: {
          templateType: 'ApexClass',
          options: { template: 'Batchable', classname: 'Example', sobjecttype: 'bad object' }
        },
        paths: [['options', 'sobjecttype']]
      },
      {
        request: {
          templateType: 'LightningOut',
          options: { runtime: 'CLWR', access: 'guest', appName: 'Invalid Name', components: ['not valid'] }
        },
        paths: [
          ['options', 'appName'],
          ['options', 'components', 0]
        ]
      },
      {
        request: {
          templateType: 'LightningOut',
          options: {
            runtime: 'CLWR',
            appName: 'Example',
            hostDomains: ['https://example.com/path'],
            eca: { name: 'Example', contactEmail: 'not-an-email', callbackUrl: 'http://example.com/callback' }
          }
        },
        paths: [
          ['options', 'hostDomains'],
          ['options', 'eca', 'contactEmail'],
          ['options', 'eca', 'callbackUrl']
        ]
      },
      {
        request: {
          templateType: 'Project',
          options: {
            template: 'compute',
            projectname: 'No_Underscores',
            defaultpackagedir: 'force-app',
            ns: 'example',
            manifest: false,
            loginurl: 'https://login.salesforce.com',
            computeContactEmail: 'not-an-email'
          }
        },
        paths: [
          ['options', 'projectname'],
          ['options', 'computeLanguage'],
          ['options', 'computeContactEmail']
        ]
      },
      {
        request: {
          templateType: 'ComputeApp',
          options: { appname: 'No_Underscores', computeLanguage: 'node', computeContactEmail: 'not-an-email' }
        },
        paths: [
          ['options', 'appname'],
          ['options', 'computeContactEmail']
        ]
      },
      {
        request: {
          templateType: 'ComputeApp',
          options: { appname: 'Example', computeLanguage: 'node', computeContactEmail: 'a@b.test' }
        },
        paths: [['options', 'outputdir']]
      },
      {
        request: {
          templateType: 'LightningComponent',
          options: { componentname: 'Example', template: 'default', type: 'lwc', internal: false }
        },
        paths: [['options', 'outputdir']]
      },
      {
        request: {
          templateType: 'UIEmbedding',
          options: {
            componentname: 'Example',
            src: 'http://example.com',
            title: ' ',
            sandbox: 'invalid',
            internal: true
          }
        },
        paths: [
          ['options', 'src'],
          ['options', 'title'],
          ['options', 'sandbox']
        ]
      },
      {
        request: {
          templateType: 'StaticResource',
          options: { resourcename: 'Example', contenttype: 'invalid', template: 'empty' }
        },
        paths: [['options', 'contenttype']]
      },
      {
        request: {
          templateType: 'DigitalExperienceSite',
          options: {
            template: 'Example',
            sitename: 'Example Site',
            urlpathprefix: 'bad-prefix',
            adminemail: 'a@b.test'
          }
        },
        paths: [['options', 'urlpathprefix']]
      }
    ] satisfies { request: GenerateRequest; paths: (string | number)[][] }[])(
      'validates $paths before looking up the generator',
      async ({ request, paths }) => {
        const getGenerator = vi.spyOn(generators, 'get');
        const error = await Effect.runPromise(
          Effect.flip(generate({ ...request, options: { ...request.options, outputdir: cwd } } as GenerateRequest))
        );
        const actualPaths = issuePaths(error);
        expect(actualPaths).toHaveLength(paths.length);
        expect(actualPaths).toEqual(expect.arrayContaining(paths));
        expect(getGenerator).not.toHaveBeenCalled();
        expect(await readdir(cwd)).toEqual([]);
      }
    );

    it.each(['ReactBasic', 'rEaCtBaSiC'])('generates the React UI bundle for %s', async (template) => {
      const output = await Effect.runPromise(
        generate({ templateType: 'UIBundle', options: { template, bundlename: 'Example', outputdir: cwd } })
      );
      expect(await readdir(path.join(output.outputDir, 'Example'))).toContain('package.json');
      expect(await readdir(path.join(output.outputDir, 'Example', 'src'))).toContain('app.tsx');
    });

    it('reports an invalid discriminator at templateType', async () => {
      // @ts-expect-error JavaScript callers can pass invalid template types.
      const program = generate({ templateType: 'Invalid', options: apexClassOptions });
      const error = await Effect.runPromise(Effect.flip(program));
      expect(issuePaths(error)).toEqual([['templateType']]);
    });

    it('requires entityName for RecordPage requests and documents it in the schema', async () => {
      const request = {
        templateType: 'Flexipage',
        options: { template: 'RecordPage', flexipagename: 'Example' }
      } as const;
      // @ts-expect-error RecordPage requests require an entityName.
      const program = generate(request);
      const error = await Effect.runPromise(Effect.flip(program));
      expect(issuePaths(error)).toEqual([['options', 'entityName']]);
      assert(error instanceof Schema.SchemaError);
      expect(SchemaIssue.makeFormatterStandardSchemaV1()(error.issue).issues[0]?.message).toBe(
        nls.localize('RecordPageRequiresEntityName')
      );
      const annotation = Schema.resolveAnnotations(FlexipageOptionsSchema.cases.RecordPage.fields.entityName);
      expect(annotation?.description).toContain('Required for RecordPage');
      expect(annotation?.examples).toEqual(['Account', 'Rental_Property__c']);

      expect({
        ...request,
        options: { ...request.options, entityName: 'Account' }
      } satisfies GenerateRequest).toBeDefined();
    });

    it('rejects an empty RecordPage entityName at its field path', async () => {
      const error = await Effect.runPromise(
        Effect.flip(
          generate({
            templateType: 'Flexipage',
            options: { template: 'RecordPage', flexipagename: 'Example', entityName: '' }
          })
        )
      );
      expect(issuePaths(error)).toEqual([['options', 'entityName']]);
      assert(error instanceof Schema.SchemaError);
      expect(SchemaIssue.makeFormatterStandardSchemaV1()(error.issue).issues[0]?.message).toBe(
        nls.localize('RecordPageRequiresEntityName')
      );
    });

    it('rejects a legacy numeric discriminator', async () => {
      // @ts-expect-error The Effect API accepts string template types, not legacy numeric values.
      const program = generate({ templateType: TemplateType.ApexClass, options: apexClassOptions });
      const error = await Effect.runPromise(Effect.flip(program));
      expect(issuePaths(error)).toEqual([['templateType']]);
    });

    it('keeps template names closed for FlexiPages', async () => {
      const request = {
        templateType: 'Flexipage' as const,
        options: { template: 'CustomPage', flexipagename: 'Example', outputdir: cwd },
        customTemplatesRootPathOrGitRepo: cwd
      };
      // @ts-expect-error A custom template root does not add new FlexiPage template names.
      const error = await Effect.runPromise(Effect.flip(generate(request)));
      expect(issuePaths(error)).toEqual([['options', 'template']]);
    });

    it('uses the supplied built-in directory and gives matching custom templates precedence', async () => {
      const templatesRootPath = path.join(cwd, 'built-in');
      const customTemplatesRootPathOrGitRepo = path.join(cwd, 'custom');
      const builtInApex = path.join(templatesRootPath, 'apexclass');
      const customApex = path.join(customTemplatesRootPathOrGitRepo, 'apexclass');
      await Promise.all([mkdir(builtInApex, { recursive: true }), mkdir(customApex, { recursive: true })]);
      await Promise.all([
        writeFile(path.join(builtInApex, 'DefaultApexClass.cls'), 'built-in <%= apiName %>'),
        writeFile(path.join(builtInApex, '_class.cls-meta.xml'), 'built-in metadata'),
        writeFile(path.join(customApex, 'DefaultApexClass.cls'), 'custom <%= apiName %>'),
        writeFile(path.join(customApex, 'CustomOnly.cls'), 'custom-only <%= apiName %>')
      ]);

      const outputdir = path.join(cwd, 'generated');
      const builtIn = await Effect.runPromise(
        generate({ templateType: 'ApexClass', options: { ...apexClassOptions, outputdir } }, { templatesRootPath })
      );
      expect(await readFile(path.join(builtIn.outputDir, 'Example.cls'), 'utf8')).toBe('built-in Example');

      const custom = await Effect.runPromise(
        generate(
          {
            templateType: 'ApexClass',
            options: { ...apexClassOptions, outputdir },
            customTemplatesRootPathOrGitRepo
          },
          { templatesRootPath }
        )
      );
      expect(await readFile(path.join(custom.outputDir, 'Example.cls'), 'utf8')).toBe('custom Example');
      expect(await readFile(path.join(custom.outputDir, 'Example.cls-meta.xml'), 'utf8')).toBe('built-in metadata');

      const customOnly = await Effect.runPromise(
        generate(
          {
            templateType: 'ApexClass',
            options: { classname: 'Example', template: 'CustomOnly', outputdir },
            customTemplatesRootPathOrGitRepo
          },
          { templatesRootPath }
        )
      );
      expect(await readFile(path.join(customOnly.outputDir, 'Example.cls'), 'utf8')).toBe('custom-only Example');
    });
  });
});

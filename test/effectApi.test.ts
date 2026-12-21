/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import {
  type ApexClassOptions,
  type COMPUTE_LANGUAGES,
  type ComputeAppOptions,
  type CreateOutput,
  type FlexipageOptions,
  generators,
  LIGHTNING_OUT_ACCESS_MODES,
  LIGHTNING_OUT_RUNTIMES,
  type LightningOutOptions,
  type NormalizedHostDomains,
  nls,
  type PROJECT_TEMPLATES,
  type ProjectOptions,
  TemplateService,
  TemplateType,
  type UI_EMBEDDING_SANDBOX_TOKENS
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
import * as nodeFs from 'node:fs';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import type { startGeneration } from '../src/service/generateEffect.js';
import { DEFAULT_API_VERSION } from '../src/utils/constants.js';
import { FlexipageOptionsSchema } from '../src/utils/flexipageOptions.js';
import { decodeGenerateRequest, type CreateRequest } from '../src/utils/generateRequest.js';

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
    type SharedRequest = Parameters<typeof startGeneration>[0];
    expectTypeOf<CreateRequest['options']>().toEqualTypeOf<Parameters<TemplateService['create']>[1]>();
    expectTypeOf<CreateRequest['customTemplatesRootPathOrGitRepo']>().toEqualTypeOf<
      Parameters<TemplateService['create']>[2]
    >();
    expectTypeOf<GenerateRequest>().toExtend<SharedRequest>();
    expectTypeOf<{
      templateType: string;
      options: Parameters<TemplateService['create']>[1];
    }>().toExtend<SharedRequest>();
    expectTypeOf<string>().not.toExtend<SharedRequest>();
    expectTypeOf<{ templateType: string }>().not.toExtend<SharedRequest>();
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

  it('keeps generator arrays readonly and project/compute fields writable', () => {
    expectTypeOf<typeof COMPUTE_LANGUAGES>().toEqualTypeOf<readonly ['node', 'python']>();
    expectTypeOf<typeof LIGHTNING_OUT_RUNTIMES>().toEqualTypeOf<readonly ['LWR_CORE', 'CLWR']>();
    expectTypeOf<typeof LIGHTNING_OUT_ACCESS_MODES>().toEqualTypeOf<readonly ['guest', 'authenticated']>();
    expectTypeOf<typeof PROJECT_TEMPLATES>().toEqualTypeOf<
      readonly [
        'standard',
        'empty',
        'analytics',
        'reactinternalapp',
        'reactexternalapp',
        'angularinternalapp',
        'angularexternalapp',
        'vueinternalapp',
        'vueexternalapp',
        'agent',
        'nativemobile',
        'compute'
      ]
    >();
    expectTypeOf<typeof UI_EMBEDDING_SANDBOX_TOKENS>().toEqualTypeOf<
      readonly [
        'allow-forms',
        'allow-modals',
        'allow-orientation-lock',
        'allow-pointer-lock',
        'allow-popups',
        'allow-popups-to-escape-sandbox',
        'allow-presentation',
        'allow-same-origin',
        'allow-scripts',
        'allow-storage-access-by-user-activation',
        'allow-top-navigation',
        'allow-top-navigation-by-user-activation'
      ]
    >();
    expectTypeOf<NormalizedHostDomains>().toEqualTypeOf<{
      readonly origins: readonly string[];
      readonly fileTokens: readonly string[];
    }>();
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
    const error = await program.pipe(Effect.flip, Effect.runPromise);
    expect(error).toBeInstanceOf(TemplateCreateError);
    expect(error.cause).toBeInstanceOf(Schema.SchemaError);
    expect(getGenerator).not.toHaveBeenCalled();
  });

  it('creates the same files through the Promise and Effect APIs', async () => {
    const promiseCwd = path.join(cwd, 'promise');
    const effectCwd = path.join(cwd, 'effect');
    const fs = { ...nodeFs, existsSync: vi.fn(nodeFs.existsSync) };
    const context = { fs, templatesRootPath: fileURLToPath(new URL('../src/templates', import.meta.url)) };
    const program = create('ApexClass', apexClassOptions, { cwd: effectCwd, context });
    expectTypeOf(program).toEqualTypeOf<Effect.Effect<CreateOutput, TemplateCreateError>>();
    expect(existsSync(effectCwd)).toBe(false);

    const promise = new TemplateService(promiseCwd, context).create(TemplateType.ApexClass, apexClassOptions);
    expectTypeOf(promise).toEqualTypeOf<Promise<CreateOutput>>();
    expect(promise).toBeInstanceOf(Promise);

    const promiseOutput = await promise;
    expect(fs.existsSync).toHaveBeenCalled();
    fs.existsSync.mockClear();
    const effectOutput = await Effect.runPromise(program);
    expect(fs.existsSync).toHaveBeenCalled();
    expect(effectOutput.outputDir).toBe(effectCwd);
    expect(effectOutput.created).toEqual(promiseOutput.created);
    expect(effectOutput.created).toEqual(['Example.cls', 'Example.cls-meta.xml']);
    for (const name of effectOutput.created) {
      expect(await readFile(path.join(effectCwd, name), 'utf8')).toBe(
        await readFile(path.join(promiseCwd, name), 'utf8')
      );
    }
  });

  it('does not repeat generator validation after shared schema validation', async () => {
    const Generator = generators.get(TemplateType.ApexClass);
    assert(Generator);
    const validateOptions = vi.spyOn(Generator.prototype, 'validateOptions');
    await new TemplateService(path.join(cwd, 'promise')).create(TemplateType.ApexClass, apexClassOptions);
    await Effect.runPromise(
      generate({ templateType: 'ApexClass', options: apexClassOptions }, { cwd: path.join(cwd, 'effect') })
    );
    expect(validateOptions).not.toHaveBeenCalled();
  });

  it('captures synchronous generator setup errors in the Effect error channel', async () => {
    const program = create('ApexClass', { ...apexClassOptions, classname: 'Invalid Name' }, { cwd });
    const error = await program.pipe(Effect.flip, Effect.runPromise);
    expect(error).toBeInstanceOf(TemplateCreateError);
    expect(error.cause).toBeInstanceOf(Schema.SchemaError);
    expect((error.cause as Schema.SchemaError).message).toContain('Name must contain only alphanumeric characters.');
  });

  it('throws the original generator setup error synchronously in the Promise API', () => {
    const cause = new Error('filesystem unavailable');
    const fs = {
      ...nodeFs,
      existsSync: () => {
        throw cause;
      }
    };
    let caught: unknown;
    try {
      new TemplateService(cwd, { fs }).create(TemplateType.ApexClass, apexClassOptions).catch(() => undefined);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBe(cause);
  });

  it('preserves the original generator setup error in the Effect API', async () => {
    const cause = new Error('filesystem unavailable');
    const fs = {
      ...nodeFs,
      existsSync: () => {
        throw cause;
      }
    };
    const error = await create('ApexClass', apexClassOptions, { cwd, context: { fs } }).pipe(
      Effect.flip,
      Effect.runPromise
    );
    expect(error).toBeInstanceOf(TemplateCreateError);
    expect(error.cause).toBe(cause);
  });

  it('captures rejected generation in the Effect error channel', async () => {
    const customTemplatesRootPathOrGitRepo = path.join('test', 'fixtures', 'missing-custom-templates');
    const program = create('ApexClass', apexClassOptions, { cwd, customTemplatesRootPathOrGitRepo });
    const error = await program.pipe(Effect.flip, Effect.runPromise);
    expect(error).toBeInstanceOf(TemplateCreateError);
    expect(error.cause).toEqual(
      new Error(nls.localize('localCustomTemplateDoNotExist', customTemplatesRootPathOrGitRepo))
    );
    await expect(
      new TemplateService(cwd).create(TemplateType.ApexClass, apexClassOptions, customTemplatesRootPathOrGitRepo)
    ).rejects.toThrow(nls.localize('localCustomTemplateDoNotExist', customTemplatesRootPathOrGitRepo));
  });

  it('validates custom templates in the Effect error channel', () => {
    const valid = validateCustomTemplate('<%= apiName %>', 'custom.cls');
    expectTypeOf(valid).toEqualTypeOf<Effect.Effect<void, CustomTemplateValidationError>>();
    expect(Effect.runSync(valid)).toBeUndefined();

    const invalid = validateCustomTemplate('<% while (false) {} %>', 'custom.cls');
    const error = invalid.pipe(Effect.flip, Effect.runSync);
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

    it.each([false, true])('normalizes without modifying input (cwd supplied: %s)', async (useCwd) => {
      const options = { ...apexClassOptions, apiversion: undefined, outputdir: 'generated' };
      const input = { templateType: 'ApexClass', options };
      const request = await Effect.runPromise(decodeGenerateRequest(input, useCwd ? cwd : undefined));

      expect(request.options.outputdir).toBe(useCwd ? path.join(cwd, 'generated') : 'generated');
      expect(request.options.apiversion).toBe(DEFAULT_API_VERSION);
      expect(input.options).toEqual({ ...apexClassOptions, apiversion: undefined, outputdir: 'generated' });
    });

    it('ignores compute-only fields for other project templates, as v66 did', async () => {
      const request = await Effect.runPromise(
        decodeGenerateRequest({
          templateType: 'Project',
          options: {
            projectname: 'Example',
            defaultpackagedir: 'force-app',
            template: 'empty',
            computeLanguage: 'ruby',
            computeContactEmail: ''
          }
        })
      );
      expect(request.options).toHaveProperty('computeLanguage', 'ruby');
      expect(request.options).toHaveProperty('computeContactEmail', '');
    });

    it.each(LIGHTNING_OUT_RUNTIMES)('accepts the exported Lightning Out runtime %s', async (runtime) => {
      const request = await Effect.runPromise(
        decodeGenerateRequest({
          templateType: 'LightningOut',
          options: {
            runtime,
            appName: 'Example',
            hostDomains: ['https://example.com'],
            eca: { name: 'Example', contactEmail: 'a@b.test', callbackUrl: 'https://example.com' }
          }
        })
      );
      expect(request.options).toHaveProperty('runtime', runtime);
    });

    it.each(LIGHTNING_OUT_ACCESS_MODES)('accepts the exported Lightning Out access mode %s', async (access) => {
      const request = await Effect.runPromise(
        decodeGenerateRequest({
          templateType: 'LightningOut',
          options: {
            runtime: 'CLWR',
            access,
            appName: 'Example',
            hostDomains: ['https://example.com'],
            eca: { name: 'Example', contactEmail: 'a@b.test', callbackUrl: 'https://example.com' }
          }
        })
      );
      expect(request.options).toHaveProperty('access', access);
    });

    it('uses the same compute validation in the Promise and Effect APIs', async () => {
      const options = {
        projectname: 'Example',
        defaultpackagedir: 'force-app',
        template: 'compute',
        computeLanguage: 'ruby',
        outputdir: cwd
      } as const;
      const message = "Invalid computeLanguage value: 'ruby'. Must be one of: node, python.";
      expect(() => new TemplateService(cwd).create(TemplateType.Project, options)).toThrow(message);
      const error = await generate({ templateType: 'Project', options }).pipe(Effect.flip, Effect.runPromise);
      assert(error instanceof Schema.SchemaError);
      expect(SchemaIssue.makeFormatterStandardSchemaV1()(error.issue).issues[0]?.message).toBe(message);
    });

    it.each(['default', 'unknown'])('accepts UI bundle template %s as v66 did', async (template) => {
      const request = await Effect.runPromise(
        decodeGenerateRequest({ templateType: 'UIBundle', options: { template, bundlename: 'Example' } })
      );
      expect(request.options).toHaveProperty('template', template);
    });

    it('accepts a trigger without events, as v66 did', async () => {
      const request = await Effect.runPromise(
        decodeGenerateRequest({
          templateType: 'ApexTrigger',
          options: { template: 'ApexTrigger', triggername: 'Example', sobject: 'Account' }
        })
      );
      expect(request.options).not.toHaveProperty('triggerevents');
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

    it('ignores malformed guest ECA data in both APIs', async () => {
      const options = {
        runtime: 'CLWR',
        access: 'guest',
        appName: 'Example',
        apiversion: DEFAULT_API_VERSION,
        eca: { name: '1bad', contactEmail: 'invalid', callbackUrl: 'http://example.com' }
      } as const;
      const promise = await new TemplateService(path.join(cwd, 'promise')).create(TemplateType.LightningOut, options);
      const effect = await Effect.runPromise(
        generate({ templateType: 'LightningOut', options }, { cwd: path.join(cwd, 'effect') })
      );
      expect(effect.created).toEqual(promise.created);
      expect(effect.created).toHaveLength(1);
    });

    it('treats undefined optional Lightning Out fields consistently in both APIs', async () => {
      const options = {
        runtime: 'CLWR',
        access: 'guest',
        appName: 'Example',
        site: undefined,
        components: undefined,
        hostDomains: undefined,
        eca: undefined,
        apiversion: DEFAULT_API_VERSION
      } as const;
      const promise = await new TemplateService(path.join(cwd, 'promise')).create(TemplateType.LightningOut, options);
      const effect = await Effect.runPromise(
        generate({ templateType: 'LightningOut', options }, { cwd: path.join(cwd, 'effect') })
      );
      expect(effect.created).toEqual(promise.created);
    });

    it.each([
      {
        options: { access: 'guest' },
        message: 'Missing required input(s): appName, runtime.'
      },
      {
        options: {},
        message:
          'Missing required input(s): appName, eca.name, runtime, hostDomains, eca.contactEmail, eca.callbackUrl.'
      },
      {
        options: { appName: '', runtime: '', hostDomains: [], eca: { name: '', contactEmail: '', callbackUrl: '' } },
        message:
          'Missing required input(s): appName, eca.name, runtime, hostDomains, eca.contactEmail, eca.callbackUrl.'
      },
      {
        options: {
          appName: 'Example',
          runtime: 'LWR_CORE',
          hostDomains: [],
          eca: { name: 'Example', contactEmail: 'a@b.test', callbackUrl: 'https://example.com' }
        },
        message: 'Missing required input(s): hostDomains.'
      },
      {
        options: { appName: 'Example', runtime: 'bad', access: 'guest' },
        message: 'runtime must be one of: LWR_CORE, CLWR.'
      },
      {
        options: { appName: 'Example', runtime: 'CLWR', access: 'Guest' },
        message: 'access must be one of: guest, authenticated.'
      },
      {
        options: { appName: null, runtime: 'CLWR', access: 'guest' },
        message: 'Missing required input(s): appName.'
      },
      {
        options: { appName: 'Example', runtime: null, access: 'guest' },
        message: 'Missing required input(s): runtime.'
      },
      {
        options: {
          appName: 'Example',
          runtime: 'LWR_CORE',
          site: '',
          hostDomains: ['https://example.com'],
          eca: { name: 'Example', contactEmail: 'a@b.test', callbackUrl: 'https://example.com' }
        },
        message: 'site applies only to runtime CLWR; remove it for runtime LWR_CORE.'
      },
      {
        options: { appName: 'Example', runtime: 'CLWR', access: 'guest', components: [false] },
        message:
          'Invalid component reference "false": expected LWC "namespace-my-component" or "namespace/myComponent", or Aura "namespace:Name".'
      }
    ])('reports Lightning Out errors as v66 did: $message', ({ options, message }) => {
      expect(() => new TemplateService(cwd).create(TemplateType.LightningOut, { ...options, outputdir: cwd })).toThrow(
        `The Lightning Out definition is invalid:\n  - ${message}`
      );
    });

    it('treats null Lightning Out guest fields as absent, as v66 did', async () => {
      const options = {
        runtime: 'CLWR',
        access: 'guest',
        appName: 'Example',
        site: null,
        components: null,
        hostDomains: null
      } as const;
      const promise = await new TemplateService(path.join(cwd, 'promise')).create(TemplateType.LightningOut, {
        ...options,
        outputdir: path.join(cwd, 'promise')
      });
      const effect = await Effect.runPromise(
        generate(
          // @ts-expect-error Exercise v66-compatible JavaScript nulls without widening the public option type.
          { templateType: 'LightningOut', options: { ...options, outputdir: path.join(cwd, 'effect') } },
          { cwd: path.join(cwd, 'effect') }
        )
      );
      expect(effect.created).toEqual(promise.created);
      expect(effect.created).toHaveLength(1);
    });

    it('uses the supplied working directory, filesystem, and templates root', async () => {
      const workspace = path.join(cwd, 'workspace');
      const fs = { ...nodeFs, existsSync: vi.fn(nodeFs.existsSync) };
      const output = await Effect.runPromise(
        generate(
          { templateType: 'ApexClass', options: { ...apexClassOptions, outputdir: 'generated' } },
          {
            cwd: workspace,
            fs,
            templatesRootPath: fileURLToPath(new URL('../src/templates', import.meta.url))
          }
        )
      );
      expect(output.outputDir).toBe(path.join(workspace, 'generated'));
      expect(output.created).toEqual([
        path.join('generated', 'Example.cls'),
        path.join('generated', 'Example.cls-meta.xml')
      ]);
      expect(fs.existsSync).toHaveBeenCalled();
    });

    it('preserves the VS Code trigger event string through both APIs', async () => {
      const options = {
        template: 'ApexTrigger',
        triggername: 'Example',
        sobject: 'Account',
        triggerevents: 'before insert, after update',
        outputdir: 'generated'
      } as const;
      const promiseCwd = path.join(cwd, 'promise');
      const effectCwd = path.join(cwd, 'effect');
      const promise = await new TemplateService(promiseCwd).create(TemplateType.ApexTrigger, options);
      const effect = await Effect.runPromise(generate({ templateType: 'ApexTrigger', options }, { cwd: effectCwd }));
      expect(effect.created).toEqual(promise.created);
      expect(await readFile(path.join(effectCwd, 'generated', 'Example.trigger'), 'utf8')).toContain(
        '(before insert, after update)'
      );
      expect(await readFile(path.join(promiseCwd, 'generated', 'Example.trigger'), 'utf8')).toBe(
        await readFile(path.join(effectCwd, 'generated', 'Example.trigger'), 'utf8')
      );
    });

    it('rejects mismatched template/options pairs before looking up a generator or writing files', async () => {
      const getGenerator = vi.spyOn(generators, 'get');
      // @ts-expect-error Apex class options do not belong to an Apex trigger request.
      const program = generate({
        templateType: 'ApexTrigger',
        options: { ...apexClassOptions, outputdir: path.join(cwd, 'generated') }
      });
      const error = await program.pipe(Effect.flip, Effect.runPromise);
      expect(issuePaths(error)).toEqual([['options', 'triggername']]);
      expect(getGenerator).not.toHaveBeenCalled();
      expect(await readdir(cwd)).toEqual([]);
    });

    it('collects errors and ignores excess properties at every level of the selected branch', async () => {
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
      const error = await generate(request).pipe(Effect.flip, Effect.runPromise);
      expect(issuePaths(error)).toEqual([
        ['options', 'hostDomains', 0],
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
          templateType: 'ComputeApp',
          options: { appname: '9bad', computeLanguage: 'node', computeContactEmail: 'not-an-email' }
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
        const error = await generate({
          ...request,
          options: { ...request.options, outputdir: cwd }
        } as GenerateRequest).pipe(Effect.flip, Effect.runPromise);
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
      const error = await program.pipe(Effect.flip, Effect.runPromise);
      expect(issuePaths(error)).toEqual([['templateType']]);
    });

    it('requires entityName for RecordPage requests and documents it in the schema', async () => {
      const request = {
        templateType: 'Flexipage',
        options: { template: 'RecordPage', flexipagename: 'Example' }
      } as const;
      // @ts-expect-error RecordPage requests require an entityName.
      const program = generate(request);
      const error = await program.pipe(Effect.flip, Effect.runPromise);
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

    it('requires a compute language and collects other compute project errors', async () => {
      const request = {
        templateType: 'Project',
        options: {
          template: 'compute',
          projectname: '9bad',
          defaultpackagedir: 'force-app',
          computeContactEmail: 'not-an-email'
        }
      } as const;
      // @ts-expect-error Compute projects require a language.
      const error = await generate(request).pipe(Effect.flip, Effect.runPromise);
      expect(issuePaths(error)).toEqual(
        expect.arrayContaining([
          ['options', 'projectname'],
          ['options', 'computeLanguage'],
          ['options', 'computeContactEmail']
        ])
      );
    });

    it('rejects an empty RecordPage entityName at its field path', async () => {
      const error = await generate({
        templateType: 'Flexipage',
        options: { template: 'RecordPage', flexipagename: 'Example', entityName: '' }
      }).pipe(Effect.flip, Effect.runPromise);
      expect(issuePaths(error)).toEqual([['options', 'entityName']]);
      assert(error instanceof Schema.SchemaError);
      expect(SchemaIssue.makeFormatterStandardSchemaV1()(error.issue).issues[0]?.message).toBe(
        nls.localize('RecordPageRequiresEntityName')
      );
    });

    it('rejects a legacy numeric discriminator', async () => {
      // @ts-expect-error The Effect API accepts string template types, not legacy numeric values.
      const program = generate({ templateType: TemplateType.ApexClass, options: apexClassOptions });
      const error = await program.pipe(Effect.flip, Effect.runPromise);
      expect(issuePaths(error)).toEqual([['templateType']]);
    });

    it('keeps template names closed for FlexiPages', async () => {
      const request = {
        templateType: 'Flexipage' as const,
        options: { template: 'CustomPage', flexipagename: 'Example', outputdir: cwd },
        customTemplatesRootPathOrGitRepo: cwd
      };
      // @ts-expect-error A custom template root does not add new FlexiPage template names.
      const error = await generate(request).pipe(Effect.flip, Effect.runPromise);
      expect(issuePaths(error)).toEqual([['options', 'template']]);
    });

    it('reports other FlexiPage errors when the template is invalid', async () => {
      const request = {
        templateType: 'Flexipage',
        options: { template: 'Invalid', flexipagename: 'bad name', secondaryFields: Array(12).fill('Name') },
        unexpected: true
      } as const;
      // @ts-expect-error JavaScript callers can supply an invalid template.
      const error = await generate(request).pipe(Effect.flip, Effect.runPromise);
      expect(issuePaths(error)).toEqual(
        expect.arrayContaining([
          ['options', 'template'],
          ['options', 'flexipagename'],
          ['options', 'secondaryFields']
        ])
      );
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

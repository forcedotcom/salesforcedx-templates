/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { type ApexClassOptions, type CreateOutput, nls, TemplateService, TemplateType } from '@salesforce/templates';
import {
  create,
  CustomTemplateValidationError,
  TemplateCreateError,
  validateCustomTemplate
} from '@salesforce/templates/effect';
import * as Effect from 'effect/Effect';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it } from 'vitest';

const apexClassOptions: ApexClassOptions = { template: 'DefaultApexClass', classname: 'Example' };

describe('public template entry points', () => {
  let cwd: string;

  beforeEach(async () => {
    cwd = await mkdtemp(path.join(tmpdir(), 'templates-effect-'));
  });

  afterEach(async () => {
    await rm(cwd, { recursive: true, force: true });
  });

  it('creates the same files through the Promise and Effect APIs', async () => {
    const promiseCwd = path.join(cwd, 'promise');
    const effectCwd = path.join(cwd, 'effect');
    const context = { templatesRootPath: fileURLToPath(new URL('../src/templates', import.meta.url)) };
    const program = create(TemplateType.ApexClass, apexClassOptions, { cwd: effectCwd, context });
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
    const program = create(TemplateType.ApexClass, { ...apexClassOptions, classname: 'Invalid Name' }, { cwd });
    const error = await Effect.runPromise(Effect.flip(program));
    expect(error).toBeInstanceOf(TemplateCreateError);
    expect(error.cause).toEqual(new Error('Name must contain only alphanumeric characters.'));
  });

  it('captures rejected generation in the Effect error channel', async () => {
    const customTemplatesRootPathOrGitRepo = path.join('test', 'fixtures', 'missing-custom-templates');
    const program = create(TemplateType.ApexClass, apexClassOptions, { cwd, customTemplatesRootPathOrGitRepo });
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
});

/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import type { TemplateService } from './templateService.js';
import { Effect, Schema } from 'effect';
import { decodeGenerateRequest, type GenerateRequest } from '../utils/generateRequest.js';
import { TemplateType, validatedOptions, type CreateOutput, type GeneratorContext } from '../utils/generatorTypes.js';
import { importGenerator } from './generators.js';

export class TemplateCreateError extends Schema.TaggedError<TemplateCreateError>()('TemplateCreateError', {
  message: Schema.String,
  cause: Schema.Defect()
}) {}

export type GenerateOptions = GeneratorContext & {
  /** Working directory used for relative output paths and reported file names. */
  readonly cwd?: string;
};

type CreateParameters = Parameters<TemplateService['create']>;
// The legacy create API accepts the template type and options independently.
type CreateRequest = {
  templateType: string;
  options: CreateParameters[1];
  customTemplatesRootPathOrGitRepo?: CreateParameters[2];
};

export const startGeneration = Effect.fnUntraced(function* (
  request: GenerateRequest | CreateRequest,
  options?: GenerateOptions
) {
  const {
    templateType,
    options: templateOptions,
    customTemplatesRootPathOrGitRepo
  } = yield* decodeGenerateRequest(request, options?.cwd);
  const generator = yield* Effect.try({
    try: () => {
      const Generator = importGenerator(TemplateType[templateType]);
      return new Generator(templateOptions, options, options?.cwd, validatedOptions);
    },
    catch: (cause) => new TemplateCreateError({ message: 'Could not generate template files', cause })
  });
  return () => generator.run({ cwd: options?.cwd, customTemplatesRootPathOrGitRepo });
});

export const finishGeneration = (
  run: Effect.Success<ReturnType<typeof startGeneration>>
): Effect.Effect<CreateOutput, TemplateCreateError> =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => new TemplateCreateError({ message: 'Could not generate template files', cause })
  });

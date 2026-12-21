/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import type { TemplateService } from './service/templateService.js';
import type { TemplateType } from './utils/templateType.js';
import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import { validateCustomTemplate as validateTemplateContent } from './generators/baseGenerator.js';
import {
  finishGeneration,
  startGeneration,
  TemplateCreateError,
  type GenerateOptions
} from './service/generateEffect.js';
import { type GenerateRequest } from './utils/generateRequest.js';
import { type CreateOutput } from './utils/generatorTypes.js';

export type { GenerateRequest } from './utils/generateRequest.js';
export { TemplateTypeSchema, type TemplateType } from './utils/templateType.js';
export { TemplateCreateError };

type CreateParameters = Parameters<TemplateService['create']>;
type TemplateServiceConstructorParameters = ConstructorParameters<typeof TemplateService>;

export class CustomTemplateValidationError extends Schema.TaggedError<CustomTemplateValidationError>()(
  'CustomTemplateValidationError',
  { message: Schema.String, cause: Schema.Defect() }
) {}

/** Generate files when the Effect runs, using the same templates and options as `TemplateService.create`. */
export function create<TOptions extends CreateParameters[1]>(
  templateType: TemplateType,
  templateOptions: TOptions,
  options?: {
    cwd?: TemplateServiceConstructorParameters[0];
    context?: TemplateServiceConstructorParameters[1];
    customTemplatesRootPathOrGitRepo?: CreateParameters[2];
  }
): Effect.Effect<Awaited<ReturnType<TemplateService['create']>>, TemplateCreateError> {
  return startGeneration(
    {
      templateType,
      options: templateOptions,
      customTemplatesRootPathOrGitRepo: options?.customTemplatesRootPathOrGitRepo
    },
    { ...options?.context, cwd: options?.cwd }
  ).pipe(
    Effect.flatMap(finishGeneration),
    Effect.mapError((cause) =>
      Schema.is(TemplateCreateError)(cause)
        ? cause
        : new TemplateCreateError({ message: 'Could not generate template files', cause })
    )
  );
}

/** Validate a generation request and generate files when the Effect runs. */
export const generate = Effect.fnUntraced(function* (
  request: GenerateRequest,
  options?: GenerateOptions
): Effect.fn.Return<CreateOutput, Schema.SchemaError | TemplateCreateError> {
  const result = yield* startGeneration(request, options);
  return yield* finishGeneration(result);
});

export function validateCustomTemplate(
  ...[templateContent, templatePath]: Parameters<typeof validateTemplateContent>
): Effect.Effect<void, CustomTemplateValidationError> {
  return Effect.try({
    try: () => validateTemplateContent(templateContent, templatePath),
    catch: (cause) => new CustomTemplateValidationError({ message: `Invalid custom template: ${templatePath}`, cause })
  });
}

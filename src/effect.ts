/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import * as Effect from 'effect/Effect';
import * as Schema from 'effect/Schema';
import { validateCustomTemplate as validateTemplateContent } from './generators/baseGenerator.js';
import { importGenerator, TemplateService } from './service/templateService.js';
import { decodeGenerateRequest, type GenerateRequest } from './utils/generateRequest.js';
import {
  TemplateType as LegacyTemplateType,
  type CreateOutput,
  type GeneratorContext
} from './utils/generatorTypes.js';
import { TemplateTypeSchema, type TemplateType } from './utils/templateType.js';

export type { GenerateRequest } from './utils/generateRequest.js';
export { TemplateTypeSchema, type TemplateType } from './utils/templateType.js';

type CreateParameters = Parameters<TemplateService['create']>;
type TemplateServiceConstructorParameters = ConstructorParameters<typeof TemplateService>;

export class TemplateCreateError extends Schema.TaggedError<TemplateCreateError>()('TemplateCreateError', {
  message: Schema.String,
  cause: Schema.Defect()
}) {}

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
  return Effect.gen(function* () {
    const validatedTemplateType = yield* Schema.decodeEffect(TemplateTypeSchema)(templateType).pipe(
      Effect.mapError((cause) => new TemplateCreateError({ message: 'Could not generate template files', cause }))
    );
    return yield* Effect.tryPromise({
      try: () =>
        new TemplateService(options?.cwd, options?.context).create(
          LegacyTemplateType[validatedTemplateType],
          templateOptions,
          options?.customTemplatesRootPathOrGitRepo
        ),
      catch: (cause) => new TemplateCreateError({ message: 'Could not generate template files', cause })
    });
  });
}

/** Validate a generation request and generate files when the Effect runs. */
export const generate = Effect.fnUntraced(function* (
  request: GenerateRequest,
  options?: {
    /** Absolute path to the built-in templates directory. */
    readonly templatesRootPath?: string;
  }
): Effect.fn.Return<CreateOutput, Schema.SchemaError | TemplateCreateError> {
  const {
    templateType,
    options: templateOptions,
    customTemplatesRootPathOrGitRepo
  } = yield* decodeGenerateRequest(request);
  const context: GeneratorContext = { templatesRootPath: options?.templatesRootPath };
  return yield* Effect.tryPromise({
    try: () => {
      const Generator = importGenerator(LegacyTemplateType[templateType]);
      return new Generator(templateOptions, context).run({ customTemplatesRootPathOrGitRepo });
    },
    catch: (cause) => new TemplateCreateError({ message: 'Could not generate template files', cause })
  });
});

export function validateCustomTemplate(
  ...[templateContent, templatePath]: Parameters<typeof validateTemplateContent>
): Effect.Effect<void, CustomTemplateValidationError> {
  return Effect.try({
    try: () => validateTemplateContent(templateContent, templatePath),
    catch: (cause) => new CustomTemplateValidationError({ message: `Invalid custom template: ${templatePath}`, cause })
  });
}

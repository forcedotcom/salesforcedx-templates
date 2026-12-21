/*
 * Copyright (c) 2020, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Effect, Match, Result, Schema, SchemaIssue } from 'effect';
import { nls } from '../i18n/index.js';
import {
  TemplateType,
  type CreateOutput,
  type GeneratorContext,
  type TemplateOptions
} from '../utils/generatorTypes.js';
import { formatLightningOutValidationError } from '../utils/lightningOut.js';
import { finishGeneration, startGeneration, TemplateCreateError } from './generateEffect.js';

export { generators, importGenerator } from './generators.js';

/**
 * Template Service
 */
export class TemplateService {
  private static instance: TemplateService;
  private _cwd: string;
  private _context: GeneratorContext | undefined;

  constructor(cwd?: string, context?: GeneratorContext) {
    this._cwd = cwd ?? process.cwd();
    this._context = context;
  }

  /**
   * Get an instance of TemplateService
   * @param cwd cwd of current environment. CLI: don't need to set explicitly. VS Code: it's typically the root workspace path
   * @param context optional generator context with fs and templatesRootPath
   */
  public static getInstance(cwd?: string, context?: GeneratorContext): TemplateService {
    if (!TemplateService.instance) {
      TemplateService.instance = new TemplateService(cwd, context);
    } else {
      if (cwd) {
        TemplateService.instance.cwd = cwd;
      }
      if (context) {
        TemplateService.instance._context = context;
      }
    }
    return TemplateService.instance;
  }

  /**
   * Getting cwd of current environment
   */
  public get cwd(): string {
    return this._cwd;
  }

  /**
   * Setting cwd of current environment
   * In VS Code, it's typically the root workspace path
   */
  public set cwd(cwd: string) {
    this._cwd = cwd;
  }

  /**
   * Create using templates
   * @param templateType template type
   * @param templateOptions template options
   * @param customTemplatesRootPathOrGitRepo custom templates root path or git repo. If not specified, use built-in templates
   */
  public create<TOptions extends TemplateOptions>(
    templateType: TemplateType,
    templateOptions: TOptions,
    customTemplatesRootPathOrGitRepo?: string
  ): Promise<CreateOutput> {
    const request = {
      templateType: TemplateType[templateType],
      options: templateOptions,
      customTemplatesRootPathOrGitRepo
    };
    // The v66 Promise API throws validation errors before returning the generation Promise.
    const started = startGeneration(request, { ...this._context, cwd: this.cwd }).pipe(Effect.result, Effect.runSync);
    if (Result.isFailure(started)) {
      throw Match.value(started.failure).pipe(
        Match.tagsExhaustive({
          SchemaError: (error) => {
            const issues = SchemaIssue.makeFormatterStandardSchemaV1()(error.issue).issues;
            if (issues.some(({ path }) => path?.[0] === 'templateType')) {
              return new Error(nls.localize('templateTypeNotFound'));
            }
            if (templateType === TemplateType.LightningOut) {
              return formatLightningOutValidationError(error, templateOptions);
            }
            const issue =
              templateType === TemplateType.Project
                ? (issues.find(({ path }) => path?.[1] === 'template') ??
                  issues.find(({ path }) => path?.[1] === 'lwcLanguage') ??
                  issues[0])
                : templateType === TemplateType.ApexClass
                  ? (issues.find(({ path }) => path?.[1] === 'template') ?? issues[0])
                  : issues[0];
            return new Error(issue?.message ?? error.message);
          },
          TemplateCreateError: ({ cause }) => cause
        })
      );
    }
    const result = started.success();
    return Effect.runPromise(finishGeneration(() => result)).catch((error: unknown) => {
      throw Schema.is(TemplateCreateError)(error) ? error.cause : error;
    });
  }
}

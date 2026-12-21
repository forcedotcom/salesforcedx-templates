/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Effect, Schema, type Types } from 'effect';
import { resolve } from 'node:path';
import { nls } from '../i18n/index.js';
import { computeAppEcaDirectoryError } from './computeApp.js';
import { CreateUtil, templateNameError } from './createUtil.js';
import { withTemplateOptions, type TemplateOptions } from './generatorTypes.js';
import { COMPUTE_LANGUAGES, PROJECT_TEMPLATES } from './projectTemplates.js';

const projectTemplate = Schema.Literals(PROJECT_TEMPLATES);
const nonComputeProjectTemplates = Schema.Literals(PROJECT_TEMPLATES.filter((template) => template !== 'compute'));
const computeLanguages = Schema.Literals(COMPUTE_LANGUAGES);
const lwcLanguages = Schema.Literals(['javascript', 'typescript']);
const lwcLanguageInput = Schema.String.check(
  Schema.makeFilter((value) =>
    value === '' || Schema.is(lwcLanguages)(value) ? undefined : nls.localize('InvalidLwcLanguage', value)
  )
).pipe(Schema.decodeTo(Schema.Union([lwcLanguages, Schema.Literal('')])));
const computeLanguage = Schema.NullOr(Schema.String)
  .check(
    Schema.makeFilter((value) =>
      Schema.is(computeLanguages)(value)
        ? undefined
        : nls.localize('InvalidComputeLanguage', String(value), COMPUTE_LANGUAGES.join(', '))
    )
  )
  .pipe(Schema.decodeTo(computeLanguages));
const projectComputeLanguageRequired = () =>
  nls.localize('ProjectComputeLanguageRequired', COMPUTE_LANGUAGES.join(', '));
const projectTemplateInput = Schema.Unknown.check(
  Schema.makeFilter((value) => templateNameError(String(value))),
  Schema.makeFilter((value) =>
    Schema.is(projectTemplate)(value)
      ? undefined
      : nls.localize('InvalidProjectTemplate', String(value), PROJECT_TEMPLATES.join(', '))
  )
).pipe(Schema.decodeTo(projectTemplate), Schema.withDecodingDefault(Effect.undefined));

const projectOptions = Schema.Struct({
  projectname: Schema.String,
  defaultpackagedir: Schema.String,
  ns: Schema.String.annotate({ description: 'Namespace; `namespace` was reserved by the Yeoman generator.' }),
  template: projectTemplate,
  manifest: Schema.Boolean,
  loginurl: Schema.String,
  lwcLanguage: Schema.optionalKey(lwcLanguages),
  computeLanguage: Schema.optionalKey(computeLanguage).annotate({
    description: 'Starter app language. Required for the compute template; ignored otherwise.'
  }),
  computeContactEmail: Schema.optionalKey(Schema.String).annotate({
    description: 'Contact email for the compute app External Client App. Ignored for other templates.'
  })
});

export interface ProjectOptions extends TemplateOptions, Types.Mutable<typeof projectOptions.Type> {}

const computeAppOptions = Schema.Struct({
  appname: Schema.String.check(
    Schema.makeFilter(templateNameError),
    Schema.makeFilter((value) =>
      value.length <= 80 ? undefined : nls.localize('ComputeAppNameTooLong', String(value.length))
    )
  ).annotate({
    description: 'Compute app, folder, and External Client App name.'
  }),
  computeLanguage: computeLanguage.annotate({ description: 'Starter app language.' }).pipe(
    Schema.annotateKey({
      messageMissingKey: nls.localize('InvalidComputeLanguage', 'undefined', COMPUTE_LANGUAGES.join(', '))
    })
  ),
  computeContactEmail: Schema.optionalKey(Schema.String).annotate({
    description: 'Contact email for the External Client App generated next to the computeApps folder.'
  })
});

export interface ComputeAppOptions extends TemplateOptions, Types.Mutable<typeof computeAppOptions.Type> {}

const computeEmail = Schema.NullOr(Schema.String)
  .check(
    Schema.makeFilter((value) =>
      /^[^\s@<>&"']+@[^\s@<>&"']+\.[^\s@<>&"']+$/.test(String(value))
        ? undefined
        : nls.localize('InvalidComputeContactEmail', String(value))
    )
  )
  .pipe(Schema.decodeTo(Schema.String));
const projectOptionsWithDefaults = projectOptions.pipe(
  withTemplateOptions,
  Schema.fieldsAssign({
    ns: Schema.optional(Schema.String),
    manifest: Schema.optional(Schema.Boolean),
    loginurl: Schema.optional(Schema.String),
    lwcLanguage: lwcLanguageInput.pipe(Schema.NullOr, Schema.optional)
  })
);
const computeProjectOptions = projectOptionsWithDefaults.pipe(
  Schema.fieldsAssign({
    template: Schema.Literal('compute'),
    projectname: Schema.String.check(Schema.makeFilter(templateNameError)),
    computeLanguage: Schema.NullOr(Schema.String)
      .check(Schema.makeFilter((value) => (value ? undefined : projectComputeLanguageRequired())))
      .pipe(
        Schema.decodeTo(computeLanguage),
        Schema.annotateKey({ messageMissingKey: projectComputeLanguageRequired() })
      ),
    computeContactEmail: Schema.optional(computeEmail)
  })
);
const nonComputeProjectOptions = projectOptionsWithDefaults.pipe(
  Schema.fieldsAssign({
    template: nonComputeProjectTemplates,
    computeLanguage: Schema.optional(Schema.Unknown),
    computeContactEmail: Schema.optional(Schema.Unknown)
  })
);
export const ProjectOptionsSchema = Schema.Union([computeProjectOptions, nonComputeProjectOptions]);
const invalidProjectOptions = projectOptionsWithDefaults.pipe(
  Schema.fieldsAssign({
    template: projectTemplateInput,
    computeLanguage: Schema.optional(Schema.Unknown),
    computeContactEmail: Schema.optional(Schema.Unknown)
  })
);
const isComputeProjectRequest = Schema.is(
  Schema.Struct({ options: Schema.Struct({ template: Schema.Literal('compute') }) })
);
const isNonComputeProjectRequest = Schema.is(
  Schema.Struct({ options: Schema.Struct({ template: nonComputeProjectTemplates }) })
);
export function selectProjectOptionsSchema(request: unknown) {
  return isComputeProjectRequest(request)
    ? computeProjectOptions
    : isNonComputeProjectRequest(request)
      ? nonComputeProjectOptions
      : invalidProjectOptions;
}

export const ComputeAppOptionsSchema = computeAppOptions
  .pipe(
    withTemplateOptions,
    Schema.fieldsAssign({
      computeContactEmail: Schema.optionalKey(computeEmail).annotate({
        description: 'Contact email for the External Client App generated next to the computeApps folder.'
      })
    })
  )
  .check(
    Schema.makeFilter(({ outputdir, computeContactEmail }) => {
      const issue = computeAppEcaDirectoryError(resolve(outputdir ?? '.'), computeContactEmail);
      return issue ? { path: ['outputdir'], issue } : undefined;
    })
  );

const decodeProjectTemplate = Schema.decodeUnknownSync(Schema.Struct({ template: projectTemplate }));
export function checkProjectTemplate(template: unknown): void {
  decodeProjectTemplate({ template });
}

const decodeComputeLanguage = Schema.decodeUnknownSync(Schema.Struct({ computeLanguage }));
export function checkComputeLanguage(value: unknown): void {
  decodeComputeLanguage(value ? { computeLanguage: value } : {});
}

const decodeLwcLanguage = Schema.decodeUnknownSync(Schema.Struct({ lwcLanguage: projectOptions.fields.lwcLanguage }));
const decodeComputeEmail = Schema.decodeUnknownSync(Schema.Struct({ computeContactEmail: computeEmail }));
function checkComputeEmail(value: string | undefined): void {
  if (value !== undefined) decodeComputeEmail({ computeContactEmail: String(value) });
}

const decodeComputeAppName = Schema.decodeUnknownSync(Schema.Struct({ appname: computeAppOptions.fields.appname }));

export function validateProjectOptions(options: ProjectOptions): void {
  CreateUtil.checkInputs(options.template);
  checkProjectTemplate(options.template);
  if (options.lwcLanguage) decodeLwcLanguage({ lwcLanguage: options.lwcLanguage });
  if (options.template === 'compute') {
    // The project name is also used in app paths, XML and source code.
    checkComputeAppName(options.projectname);
    if (!options.computeLanguage) {
      throw new Error(projectComputeLanguageRequired());
    }
    checkComputeLanguage(options.computeLanguage);
    checkComputeEmail(options.computeContactEmail);
  }
}

/** Compute app names are stricter than the shared name check: the deploy rejects underscores. */
function checkComputeAppName(name: string): void {
  CreateUtil.checkInputs(name);
}

export function validateComputeAppOptions(options: ComputeAppOptions): void {
  const { appname } = decodeComputeAppName(options);
  checkComputeAppName(appname);
  checkComputeLanguage(options.computeLanguage);
  checkComputeEmail(options.computeContactEmail);
}

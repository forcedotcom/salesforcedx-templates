/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Result, Schema, type Types } from 'effect';
import { resolve } from 'node:path';
import { nls } from '../i18n/index.js';
import { computeAppEcaDirectoryError } from './computeApp.js';
import { CreateUtil, templateNameError } from './createUtil.js';
import { contactEmailSchema } from './email.js';
import { withTemplateOptions, type TemplateOptions } from './generatorTypes.js';
import { COMPUTE_LANGUAGES, PROJECT_TEMPLATES } from './projectTemplates.js';

const projectTemplate = Schema.Literals(PROJECT_TEMPLATES);
const computeLanguage = Schema.Literals(COMPUTE_LANGUAGES);
const projectComputeLanguageRequired = () =>
  nls.localize('ProjectComputeLanguageRequired', COMPUTE_LANGUAGES.join(', '));

const projectOptions = Schema.Struct({
  projectname: Schema.String,
  defaultpackagedir: Schema.String,
  ns: Schema.String.annotate({ description: 'Namespace; `namespace` was reserved by the Yeoman generator.' }),
  template: projectTemplate,
  manifest: Schema.Boolean,
  loginurl: Schema.String,
  lwcLanguage: Schema.optionalKey(Schema.Literals(['javascript', 'typescript'])),
  computeLanguage: Schema.optionalKey(computeLanguage).annotate({
    description: 'Starter app language. Required for the compute template; ignored otherwise.'
  }),
  computeContactEmail: Schema.optionalKey(Schema.String).annotate({
    description: 'Contact email for the compute app External Client App. Ignored for other templates.'
  })
});

export interface ProjectOptions extends TemplateOptions, Types.Mutable<typeof projectOptions.Type> {}

const computeAppOptions = Schema.Struct({
  appname: Schema.String.check(Schema.isMaxLength(80)).annotate({
    description: 'Compute app, folder, and External Client App name.'
  }),
  computeLanguage: computeLanguage.annotate({ description: 'Starter app language.' }),
  computeContactEmail: Schema.optionalKey(Schema.String).annotate({
    description: 'Contact email for the External Client App generated next to the computeApps folder.'
  })
});

export interface ComputeAppOptions extends TemplateOptions, Types.Mutable<typeof computeAppOptions.Type> {}

function computeAppNameError(name: string) {
  return /^[A-Za-z][A-Za-z0-9]*$/.test(name) ? undefined : nls.localize('ComputeAppNameError');
}

const invalidComputeEmail = nls.localize('InvalidComputeContactEmail');
// Unlike Lightning Out, Compute historically rejected these XML metacharacters.
const computeEmail = contactEmailSchema(invalidComputeEmail).check(
  Schema.isPattern(/^[^<>&"']*$/, { message: invalidComputeEmail })
);
const decodeComputeEmailValue = Schema.decodeResult(computeEmail);

const checkProjectComputeOptions = Schema.makeFilter(
  ({ template, projectname, computeLanguage: language, computeContactEmail }: ProjectOptions) => {
    if (template !== 'compute') return undefined;
    const issues: Schema.FilterIssue[] = [];
    const nameError = templateNameError(projectname) ?? computeAppNameError(projectname);
    if (nameError) issues.push({ path: ['projectname'], issue: nameError });
    if (!language) issues.push({ path: ['computeLanguage'], issue: projectComputeLanguageRequired() });
    if (computeContactEmail !== undefined) {
      const email = decodeComputeEmailValue(computeContactEmail);
      if (Result.isFailure(email)) issues.push({ path: ['computeContactEmail'], issue: email.failure.issue });
    }
    return issues;
  }
);

export const ProjectOptionsSchema = projectOptions
  .pipe(
    withTemplateOptions,
    Schema.fieldsAssign({
      template: projectTemplate.check(Schema.makeFilter(templateNameError))
    })
  )
  .check(checkProjectComputeOptions);

export const ComputeAppOptionsSchema = computeAppOptions
  .pipe(
    withTemplateOptions,
    Schema.fieldsAssign({
      appname: computeAppOptions.fields.appname.check(
        Schema.makeFilter((name) => templateNameError(name) ?? computeAppNameError(name))
      ),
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
  const error = computeAppNameError(name);
  if (error) throw new Error(error);
}

export function validateComputeAppOptions(options: ComputeAppOptions): void {
  const { appname } = decodeComputeAppName(options);
  checkComputeAppName(appname);
  checkComputeLanguage(options.computeLanguage);
  checkComputeEmail(options.computeContactEmail);
}

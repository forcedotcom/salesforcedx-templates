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

// Effect snapshots literal choices, so rebuild these schemas when checking the mutable exports.
const projectTemplate = () => Schema.Literals(PROJECT_TEMPLATES);
const computeLanguage = () => Schema.Literals(COMPUTE_LANGUAGES);
const projectComputeLanguageRequired = () =>
  nls.localize('ProjectComputeLanguageRequired', COMPUTE_LANGUAGES.join(', '));

const projectOptions = Schema.Struct({
  projectname: Schema.String,
  defaultpackagedir: Schema.String,
  /** Namespace; `namespace` was a reserved keyword for the Yeoman generator. */
  ns: Schema.String,
  template: projectTemplate(),
  manifest: Schema.Boolean,
  loginurl: Schema.String,
  lwcLanguage: Schema.optionalKey(Schema.Literals(['javascript', 'typescript'])),
  /** Language of the starter app. Required when template is 'compute'; ignored otherwise. */
  computeLanguage: Schema.optionalKey(computeLanguage()),
  /**
   * Contact email for the compute app's External Client App. When set with the 'compute' template, the
   * External Client App metadata that AppLink callouts need is also generated; ignored otherwise.
   */
  computeContactEmail: Schema.optionalKey(Schema.String)
});

export interface ProjectOptions extends TemplateOptions, Types.Mutable<typeof projectOptions.Type> {}

const computeAppOptions = Schema.Struct({
  /** Name of the compute app. Also the folder name and the name of its External Client App. */
  appname: Schema.String.check(Schema.isMaxLength(80)),
  /** Language of the starter app. */
  computeLanguage: computeLanguage(),
  /**
   * Contact email for the app's External Client App. When set, the External Client App metadata that
   * AppLink callouts need is also generated, next to the computeApps folder.
   */
  computeContactEmail: Schema.optionalKey(Schema.String)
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

export const makeProjectOptionsSchema = () =>
  projectOptions
    .pipe(
      withTemplateOptions,
      Schema.fieldsAssign({
        template: projectTemplate().check(Schema.makeFilter(templateNameError)),
        computeLanguage: Schema.optionalKey(computeLanguage())
      })
    )
    .check(checkProjectComputeOptions);

export const makeComputeAppOptionsSchema = () =>
  computeAppOptions
    .pipe(
      withTemplateOptions,
      Schema.fieldsAssign({
        appname: computeAppOptions.fields.appname.check(
          Schema.makeFilter((name) => templateNameError(name) ?? computeAppNameError(name))
        ),
        computeLanguage: computeLanguage(),
        computeContactEmail: Schema.optionalKey(computeEmail)
      })
    )
    .check(
      Schema.makeFilter(({ outputdir, computeContactEmail }) => {
        const issue = computeAppEcaDirectoryError(resolve(outputdir ?? '.'), computeContactEmail);
        return issue ? { path: ['outputdir'], issue } : undefined;
      })
    );

export function checkProjectTemplate(template: unknown): void {
  Schema.decodeUnknownSync(Schema.Struct({ template: projectTemplate() }))({ template });
}

export function checkComputeLanguage(value: unknown): void {
  Schema.decodeUnknownSync(Schema.Struct({ computeLanguage: computeLanguage() }))(
    value ? { computeLanguage: value } : {}
  );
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

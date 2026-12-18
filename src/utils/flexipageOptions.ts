/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Result, Schema, SchemaIssue, type Types } from 'effect';
import { nls } from '../i18n/index.js';
import { templateName, withTemplateOptions, type TemplateOptions } from './generatorTypes.js';

const MAX_SECONDARY_FIELDS = 11;
const stringArray = Schema.mutable(Schema.Array(Schema.String));
const flexipageSecondaryFields = stringArray.check(Schema.isMaxLength(MAX_SECONDARY_FIELDS));

const flexipageOptions = Schema.Struct({
  flexipagename: templateName,
  template: Schema.Literals(['RecordPage', 'AppPage', 'HomePage']),
  flexipageTemplatesGitRepo: Schema.optionalKey(Schema.String), // Uses local templates if not provided
  forceLoadingRemoteRepo: Schema.optionalKey(Schema.Boolean),
  masterlabel: Schema.optionalKey(Schema.String),
  description: Schema.optionalKey(Schema.String),
  internal: Schema.optionalKey(Schema.Boolean),
  // RecordPage specific options
  entityName: Schema.optionalKey(Schema.String), // Required for RecordPage (e.g., 'Account', 'Rental_Property__c')
  primaryField: Schema.optionalKey(Schema.String), // Single primary field for dynamic highlights (e.g., 'Name')
  secondaryFields: Schema.optional(flexipageSecondaryFields),
  detailFields: Schema.optionalKey(stringArray) // Fields to display in the Details tab field section
});

export interface FlexipageOptions extends TemplateOptions, Types.Mutable<typeof flexipageOptions.Type> {}

function recordPageEntityNameError({ template, entityName }: { template: string; entityName?: unknown }) {
  return template === 'RecordPage' && !entityName ? nls.localize('RecordPageRequiresEntityName') : undefined;
}

export const FlexipageOptionsSchema = flexipageOptions.pipe(withTemplateOptions).check(
  Schema.makeFilter((options) => {
    const issue = recordPageEntityNameError(options);
    return issue ? { path: ['entityName'], issue } : undefined;
  })
);

const decodeFlexipageTemplate = Schema.decodeUnknownSync(
  Schema.Struct({ template: flexipageOptions.fields.template, entityName: Schema.Unknown }).check(
    Schema.makeFilter(recordPageEntityNameError)
  )
);
export function checkFlexipageTemplate(template: unknown, entityName?: unknown): void {
  decodeFlexipageTemplate({ template, entityName });
}

const decodeFlexipageSecondaryFields = Schema.decodeUnknownResult(
  // The generator treats null as no fields for JavaScript callers.
  Schema.Struct({ secondaryFields: Schema.optional(Schema.NullOr(flexipageSecondaryFields)) }),
  { reportInput: true }
);
const formatFlexipageSecondaryFields = SchemaIssue.makeFormatterStandardSchemaV1({
  checkHook: ({ input }) =>
    Array.isArray(input)
      ? nls.localize('TooManySecondaryFields', input.length.toString(), MAX_SECONDARY_FIELDS.toString())
      : undefined
});
export function checkFlexipageSecondaryFields(options: Pick<FlexipageOptions, 'secondaryFields'>): void {
  const result = decodeFlexipageSecondaryFields(options);
  if (Result.isFailure(result)) {
    throw new Error(formatFlexipageSecondaryFields(result.failure.issue).issues[0]?.message ?? result.failure.message);
  }
}

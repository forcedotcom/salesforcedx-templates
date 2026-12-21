/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Result, Schema, SchemaIssue } from 'effect';
import { nls } from '../i18n/index.js';
import { templateName, withTemplateOptions, type TemplateOptions } from './generatorTypes.js';

const MAX_SECONDARY_FIELDS = 11;
const flexipageSecondaryFields = Schema.Array(Schema.String).check(Schema.isMaxLength(MAX_SECONDARY_FIELDS));
const entityNameAnnotations = {
  description: 'Salesforce object API name. Required for RecordPage.',
  examples: ['Account', 'Rental_Property__c']
};
const entityNameSchema = Schema.String.annotate(entityNameAnnotations);
const flexipageTemplates = Schema.Literals(['RecordPage', 'AppPage', 'HomePage']);

const flexipageOptions = Schema.Struct({
  flexipagename: templateName,
  template: flexipageTemplates,
  flexipageTemplatesGitRepo: Schema.optionalKey(Schema.String).annotate({
    description: 'Custom templates repository. Uses local templates if omitted.'
  }),
  forceLoadingRemoteRepo: Schema.optionalKey(Schema.Boolean),
  masterlabel: Schema.optionalKey(Schema.String),
  description: Schema.optionalKey(Schema.String),
  internal: Schema.optionalKey(Schema.Boolean),
  entityName: Schema.optionalKey(entityNameSchema),
  primaryField: Schema.optionalKey(Schema.String).annotate({
    description: 'RecordPage primary field for dynamic highlights.',
    examples: ['Name']
  }),
  secondaryFields: Schema.optional(flexipageSecondaryFields).annotate({
    description: 'RecordPage secondary fields for dynamic highlights.'
  }),
  detailFields: Schema.String.pipe(Schema.Array, Schema.optionalKey).annotate({
    description: 'RecordPage fields to display in the Details tab.'
  })
});

export type FlexipageOptions = TemplateOptions & typeof flexipageOptions.Type;

function recordPageEntityNameError({ template, entityName }: { template: string; entityName?: unknown }) {
  return template === 'RecordPage' && !entityName ? nls.localize('RecordPageRequiresEntityName') : undefined;
}

const flexipageOptionsWithDefaults = flexipageOptions.pipe(
  withTemplateOptions,
  Schema.fieldsAssign({
    template: templateName
      .check(
        Schema.makeFilter((value) =>
          Schema.is(flexipageTemplates)(value)
            ? undefined
            : nls.localize('InvalidFlexipageTemplate', value, flexipageTemplates.literals.join(', '))
        )
      )
      .pipe(Schema.decodeTo(flexipageTemplates)),
    secondaryFields: flexipageSecondaryFields.pipe(Schema.NullOr, Schema.optional)
  })
);
const recordPageOptions = flexipageOptionsWithDefaults.pipe(
  Schema.fieldsAssign({
    template: Schema.Literal('RecordPage'),
    entityName: entityNameSchema
      .check(Schema.isMinLength(1, { message: nls.localize('RecordPageRequiresEntityName') }))
      .annotate(entityNameAnnotations)
      .pipe(Schema.annotateKey({ messageMissingKey: nls.localize('RecordPageRequiresEntityName') }))
  })
);
const appPageOptions = flexipageOptionsWithDefaults.pipe(Schema.fieldsAssign({ template: Schema.Literal('AppPage') }));
const homePageOptions = flexipageOptionsWithDefaults.pipe(
  Schema.fieldsAssign({ template: Schema.Literal('HomePage') })
);
export const FlexipageOptionsSchema = Schema.Union([recordPageOptions, appPageOptions, homePageOptions]).pipe(
  Schema.toTaggedUnion('template')
);

const decodeFlexipageSelector = Schema.decodeUnknownResult(
  Schema.Struct({ options: Schema.Struct({ template: flexipageOptions.fields.template }) })
);
export function selectFlexipageOptionsSchema(request: unknown) {
  const selector = decodeFlexipageSelector(request);
  return Result.isSuccess(selector)
    ? FlexipageOptionsSchema.cases[selector.success.options.template]
    : flexipageOptionsWithDefaults;
}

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
  Schema.Struct({ secondaryFields: flexipageSecondaryFields.pipe(Schema.NullOr, Schema.optional) }),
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

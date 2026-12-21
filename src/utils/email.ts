/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Schema } from 'effect';

// C0/C1 controls, DEL, and the XML 1.0 non-characters U+FFFE/U+FFFF.
export const NO_CONTROL_CHARS = Schema.isPattern(/^[^\u0000-\u001f\u007f-\u009f\ufffe\uffff]*$/);

const isValidContactEmail = Schema.is(
  Schema.String.check(Schema.isPattern(/^[^@\s]+@[^@\s]+\.[^@\s]+$/), NO_CONTROL_CHARS)
);

export const contactEmailSchema = (message: (value: string) => string) =>
  Schema.String.check(Schema.makeFilter((value) => (isValidContactEmail(value) ? undefined : message(value))));

/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { describe, expect, expectTypeOf, it } from 'vitest';
import * as templates from '../src/index.js';
import { type MessageKey, nls } from '../src/index.js';

describe('public i18n API', () => {
  it('localizes bundled messages with typed keys and positional substitutions', () => {
    expectTypeOf<Parameters<typeof nls.localize>[0]>().toEqualTypeOf<MessageKey>();
    expectTypeOf<'UnknownMessageKey'>().not.toExtend<MessageKey>();
    expectTypeOf(nls.localize<'MissingLightningComponentTemplate'>).parameters.toEqualTypeOf<
      ['MissingLightningComponentTemplate', string, string]
    >();

    expect(nls.localize('AlphaNumericNameError')).toBe('Name must contain only alphanumeric characters.');
    expect(nls.localize('MissingApexClassTemplate', 'Example')).toBe(
      'Template Example not available for Apex classes.'
    );
    expect(nls.localize('MissingLightningComponentTemplate', 'Example', 'lwc')).toBe(
      'Template Example not available for component type lwc.'
    );
  });

  it('does not export legacy constructors', () => {
    expect(templates).not.toHaveProperty('Localization');
    expect(templates).not.toHaveProperty('Message');
  });
});

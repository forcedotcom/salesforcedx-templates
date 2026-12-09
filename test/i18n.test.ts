/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { describe, expect, it } from 'vitest';
import { Localization, Message, nls } from '../src/index.js';
import { Localization as DeepLocalization, Message as DeepMessage, nls as deepNls } from '../src/i18n/index.js';

describe('public i18n exports', () => {
  it('re-exports the existing singleton and constructors without changing deep imports', () => {
    expect(nls).toBe(deepNls);
    expect(Localization).toBe(DeepLocalization);
    expect(Message).toBe(DeepMessage);
  });

  it('localizes bundled messages through the package entry point', () => {
    expect(nls.localize('AlphaNumericNameError')).toBe('Name must contain only alphanumeric characters.');
    expect(nls.localize('MissingApexClassTemplate', 'Example')).toBe(
      'Template Example not available for Apex classes.'
    );
  });

  it('supports custom message bundles through the package entry point', () => {
    const localization = new Localization(new Message({ greeting: 'Hello, %s!' }));

    expect(localization.localize('greeting', 'Salesforce')).toBe('Hello, Salesforce!');
  });
});

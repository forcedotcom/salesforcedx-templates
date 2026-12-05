/*
 * Copyright (c) 2020, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { messages } from './i18n.js';
import { Localization, Message } from './localization.js';

function loadMessageBundle(): Message {
  try {
    const layer = new Message(messages);
    return layer;
  } catch {
    console.error('Cannot find messages in i18n module');
    return new Message({});
  }
}

export const nls = new Localization(loadMessageBundle());
export { Localization, Message } from './localization.js';

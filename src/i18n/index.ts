/*
 * Copyright (c) 2020, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { createNls, type Nls } from '@salesforce/vscode-i18n';
import { messages } from './i18n.js';

export type MessageKey = keyof typeof messages;
export const nls: Nls<typeof messages> = createNls({ instanceName: '@salesforce/templates', messages });

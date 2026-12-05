/*
 * Copyright (c) 2024, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import * as path from 'path';

export const DEFAULT_API_VERSION = '68.0';

export const UI_BUNDLES_DIR = 'uiBundles';

export const dirnameTemplatesDefault =
  process.env.ESBUILD_PLATFORM !== 'web' ? path.join(import.meta.dirname, '..', 'templates') : undefined;

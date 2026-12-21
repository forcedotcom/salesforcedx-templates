/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Schema } from 'effect';

export const projectTemplate = Schema.Literals([
  'standard',
  'empty',
  'analytics',
  'reactinternalapp',
  'reactexternalapp',
  'angularinternalapp',
  'angularexternalapp',
  'vueinternalapp',
  'vueexternalapp',
  'agent',
  'nativemobile',
  'compute'
]);

export const computeLanguages = Schema.Literals(['node', 'python']);

/** Built-in project templates accepted by the project generator and exposed to CLI plugins and IDEs. */
export const PROJECT_TEMPLATES = projectTemplate.literals;

/**
 * Languages supported by the compute project template (required when the template is 'compute').
 */
export const COMPUTE_LANGUAGES = computeLanguages.literals;

export type ComputeLanguage = typeof computeLanguages.Type;

export type ProjectTemplate = typeof projectTemplate.Type;

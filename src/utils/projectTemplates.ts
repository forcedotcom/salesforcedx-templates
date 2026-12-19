/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

/**
 * Built-in project templates accepted by the project generator.
 * Exposed so consumers (CLI plugins, IDEs) can derive their template choices from a single source of truth.
 */
export const PROJECT_TEMPLATES = Object.freeze([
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
] as const);

/**
 * Languages supported by the compute project template (required when the template is 'compute').
 */
export const COMPUTE_LANGUAGES = Object.freeze(['node', 'python'] as const);

export type ComputeLanguage = (typeof COMPUTE_LANGUAGES)[number];

export type ProjectTemplate = (typeof PROJECT_TEMPLATES)[number];

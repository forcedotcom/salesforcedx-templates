/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Schema } from 'effect';
import { nls } from '../i18n/index.js';

const sandboxTokenSchema = Schema.Literals([
  'allow-forms',
  'allow-modals',
  'allow-orientation-lock',
  'allow-pointer-lock',
  'allow-popups',
  'allow-popups-to-escape-sandbox',
  'allow-presentation',
  'allow-same-origin',
  'allow-scripts',
  'allow-storage-access-by-user-activation',
  'allow-top-navigation',
  'allow-top-navigation-by-user-activation'
]);
/**
 * W3C-defined iframe sandbox tokens accepted by the UI embedding wrapper template.
 * Exposed so CLI plugins can derive their flag `options` list from a single source of truth.
 */
export const UI_EMBEDDING_SANDBOX_TOKENS = sandboxTokenSchema.literals;

export type UIEmbeddingSandboxToken = typeof sandboxTokenSchema.Type;
const isValidSandboxToken = Schema.is(sandboxTokenSchema);

export function uiEmbeddingSrcError(src: string): string | undefined {
  if (!isAllowedUIEmbeddingSrcUrl(src)) return nls.localize('InvalidUIEmbeddingSrcUrl');
  if (src.includes("'")) return nls.localize('InvalidUIEmbeddingSrcChar');
  return undefined;
}

export function uiEmbeddingTitleError(title: string): string | undefined {
  if (!title?.trim()) return nls.localize('MissingUIEmbeddingTitle');
  if (title.includes('"')) return nls.localize('InvalidUIEmbeddingTitleChar');
  return undefined;
}

export function uiEmbeddingSandboxError(sandbox: string): string | undefined {
  const invalid = sandbox.split(/\s+/).filter((token) => token && !isValidSandboxToken(token));
  if (invalid.length) {
    return nls.localize('InvalidUIEmbeddingSandboxToken', invalid.join(', '), UI_EMBEDDING_SANDBOX_TOKENS.join(', '));
  }
  return undefined;
}

/**
 * Returns true if `src` is an absolute URL acceptable as the iframe source on the
 * UI embedding wrapper. https is accepted everywhere; plain http is permitted
 * only for localhost / 127.0.0.1 to support local development servers.
 */
export function isAllowedUIEmbeddingSrcUrl(src: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(src);
  } catch {
    return false;
  }
  if (parsed.protocol === 'https:') {
    return true;
  }
  if (parsed.protocol === 'http:') {
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  }
  return false;
}

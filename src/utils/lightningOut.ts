/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Effect, Result, Schema, SchemaGetter, SchemaIssue, type Types } from 'effect';
import { URL } from 'node:url';
import { inspect } from 'node:util';
import { nls } from '../i18n/index.js';
import { NO_CONTROL_CHARS, contactEmailSchema } from './email.js';
import { withTemplateOptions, type TemplateOptions } from './generatorTypes.js';

/**
 * Runtimes supported by a Lightning Out 2.0 app.
 * Exposed so CLI plugins can derive their flag `options` list from a single source of truth.
 */
export const LIGHTNING_OUT_RUNTIMES = ['LWR_CORE', 'CLWR'] as const;
export type LightningOutRuntime = (typeof LIGHTNING_OUT_RUNTIMES)[number];
export const LIGHTNING_OUT_ACCESS_MODES = ['guest', 'authenticated'] as const;

/** 'guest' | 'authenticated' — derived from the runtime list so the two cannot drift. */
export type LightningOutAccess = (typeof LIGHTNING_OUT_ACCESS_MODES)[number];

/** Result of normalizing a raw host-domain list. Arrays are index-aligned. */
export interface NormalizedHostDomains {
  /** Canonical origins (scheme://host[:port]) for allowedDomains + CorsWhitelistOrigin urlPattern. */
  origins: string[];
  /** Filesystem-safe token per origin (index-aligned with `origins`). */
  fileTokens: string[];
}

/**
 * Filesystem-/Metadata-API-safe token for an origin. Strips the scheme first
 * (so we never emit a leading "https_" the Metadata API misreads as a namespace
 * prefix), then collapses runs of non-alphanumerics to '_' and trims underscores.
 */
export function originToFileToken(origin: string): string {
  return origin
    .replace(/^https?:\/\//, '')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function normalizeOne(raw: string): { origin: string } {
  const trimmed = (raw ?? '').trim();
  if (trimmed.includes('*')) {
    throw new Error(nls.localize('InvalidLightningOutHostDomain', raw, 'wildcards are not allowed'));
  }
  let u: URL;
  try {
    u = new URL(trimmed);
  } catch {
    throw new Error(nls.localize('InvalidLightningOutHostDomain', raw, 'not a valid absolute URL'));
  }
  const scheme = u.protocol.replace(':', '').toLowerCase();
  const host = u.hostname.toLowerCase();
  // Mirror Core's LightningOutApp.isValidHostDomain: a host domain is an origin-style
  // allowlist entry, so any http or https origin is accepted (http is not restricted to
  // localhost). Other schemes (ftp/ws/...) are rejected. Since this generator is offline it
  // can't know whether a domain is dev or prod, so it defers any https-in-production policy
  // (e.g. Secure-cookie requirements) to deploy/runtime rather than rejecting http here.
  if (scheme !== 'https' && scheme !== 'http') {
    throw new Error(nls.localize('InvalidLightningOutHostDomain', raw, 'must use an http or https scheme'));
  }
  if (u.username || u.password) {
    throw new Error(nls.localize('InvalidLightningOutHostDomain', raw, 'must not contain user info'));
  }
  if ((u.pathname && u.pathname !== '/') || u.search || u.hash) {
    throw new Error(nls.localize('InvalidLightningOutHostDomain', raw, 'must not contain a path, query, or fragment'));
  }
  const defaultPort = scheme === 'https' ? '443' : '80';
  const port = u.port && u.port !== defaultPort ? `:${u.port}` : '';
  const origin = `${scheme}://${host}${port}`;
  return { origin };
}

/**
 * Normalize a raw host-domain list into canonical origins + filename tokens.
 * Lowercases scheme/host, strips default ports, rejects wildcards/paths and any
 * scheme other than http/https, dedupes case-insensitively, and throws
 * if two distinct origins collide on the same filename token.
 */
export function normalizeHostDomains(raw: readonly string[]): NormalizedHostDomains {
  const origins: string[] = [];
  const fileTokens: string[] = [];
  const seen = new Set<string>();
  const tokenToOrigin = new Map<string, string>();
  for (const entry of raw) {
    const { origin } = normalizeOne(entry);
    if (seen.has(origin)) {
      continue;
    }
    const token = originToFileToken(origin);
    const priorOrigin = tokenToOrigin.get(token);
    if (priorOrigin && priorOrigin !== origin) {
      throw new Error(nls.localize('InvalidLightningOutHostDomainCollision', origin, priorOrigin, token));
    }
    seen.add(origin);
    tokenToOrigin.set(token, origin);
    origins.push(origin);
    fileTokens.push(token);
  }
  return { origins, fileTokens };
}

const normalizeHostDomainsEffect = (hosts: readonly string[]) =>
  Effect.try({
    try: () => normalizeHostDomains(hosts),
    catch: (error) => {
      if (!(error instanceof Error)) throw error;
      return new SchemaIssue.InvalidValue({ message: error.message });
    }
  });

const display = (value: unknown): string => (typeof value === 'string' ? value : inspect(value));
// A lone UTF-16 surrogate would be written as U+FFFD in UTF-8, naming a different site.
const LONE_SURROGATE_RE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;
const isSiteName = Schema.is(
  Schema.String.check(
    Schema.isPattern(/\S/),
    NO_CONTROL_CHARS,
    Schema.makeFilter((value) => !LONE_SURROGATE_RE.test(value))
  )
);
const isContactEmail = Schema.is(contactEmailSchema());
const isHttpsCallbackUrl = Schema.is(
  Schema.String.check(
    Schema.isTrimmed(),
    NO_CONTROL_CHARS,
    Schema.makeFilter((value) => URL.parse(value)?.protocol === 'https:')
  )
);

const lightningOutSiteCheck = Schema.makeFilter((value: unknown) =>
  isSiteName(value) ? undefined : nls.localize('InvalidLightningOutSiteName')
);
const lightningOutComponentCheck = Schema.makeFilter((value: unknown) =>
  typeof value === 'string' && isValidComponentRef(value)
    ? undefined
    : nls.localize('InvalidLightningOutComponent', display(value))
);
const lightningOutContactEmailCheck = Schema.makeFilter((value: unknown) =>
  isContactEmail(value) ? undefined : nls.localize('InvalidLightningOutContactEmail', display(value))
);
const lightningOutCallbackUrlCheck = Schema.makeFilter((value: unknown) =>
  isHttpsCallbackUrl(value) ? undefined : nls.localize('InvalidLightningOutCallbackUrl', display(value))
);

const hostDomainsTypeMessage = nls.localize('InvalidLightningOutHostDomainsType');
const lightningOutHostDomains = Schema.mutable(
  Schema.Array(Schema.String.annotate({ message: hostDomainsTypeMessage }))
).annotate({ message: hostDomainsTypeMessage });
const lightningOutRequiredHostDomains = lightningOutHostDomains.check(Schema.isMinLength(1));

function lightningOutDeveloperName(field: string, maxLength: number) {
  const pattern = /^[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)*$/;
  return Schema.String.annotate({ expected: field }).check(
    Schema.makeFilter((value) =>
      pattern.test(value) ? undefined : nls.localize('InvalidLightningOutName', field, value)
    ),
    Schema.isMaxLength(maxLength)
  );
}

/**
 * Validate a Salesforce DeveloperName within a max length. Returns an error
 * string (for the caller's error list) or undefined when valid. ASCII only:
 * starts with a letter, then letters/digits/single underscores, no consecutive
 * or trailing underscore.
 */
export function checkDeveloperName(value: string, field: string, maxLength: number): string | undefined {
  const result = Schema.decodeUnknownResult(Schema.Struct({ [field]: lightningOutDeveloperName(field, maxLength) }))({
    [field]: value
  });
  return Result.isFailure(result) ? result.failure.message : undefined;
}

/**
 * True if `ref` is a component reference in kebab ("ns-my-component"), module/slash
 * ("ns/myComponent"), or Aura colon ("ns:MyComponent") form. This is a structural
 * well-formedness check only: it mirrors Core's Aura-enabled component-name validator
 * (setup_lightningout loApplicationEditHelper.validateComponentName). Because this
 * generator is offline it can't read the org's Aura-in-Lightning-Out preference, so it
 * always allows the colon (Aura) form and defers the org-policy decision to deploy time.
 */
export function isValidComponentRef(ref: string): boolean {
  return /^[a-z][a-zA-Z0-9_]*[-:/][A-Za-z][A-Za-z0-9_-]*[A-Za-z0-9]$/.test((ref ?? '').trim());
}

const stringArray = Schema.mutable(Schema.Array(Schema.String));
const ecaName = lightningOutDeveloperName('eca.name', 80);
const lightningOutEca = Schema.Struct({
  /** ECA DeveloperName (≤ 80 chars). */
  name: Schema.mutableKey(ecaName),
  /** Required contact email. */
  contactEmail: Schema.mutableKey(Schema.String),
  /** Required absolute https callback/redirect URL. */
  callbackUrl: Schema.mutableKey(Schema.String)
});
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- Preserve the public interface.
export interface LightningOutEcaOptions extends Types.Mutable<typeof lightningOutEca.Type> {}

const lightningOutBase = Schema.Struct({
  /** LightningOutApp DeveloperName AND <applicationName> value (≤ 64 chars). */
  appName: lightningOutDeveloperName('appName', 64),
  /** Optional component references exposed by the app (LWC "c/x" or Aura "c:X"). */
  components: Schema.optionalKey(Schema.mutable(Schema.Array(Schema.String.check(lightningOutComponentCheck)))),
  /**
   * CLWR only. Experience site (Network) name, emitted as <sites><siteName>.
   * Deployable at API 69.0+; the caller owns any API-version policy.
   * Omitting it for CLWR writes no <sites>, and deploying that file at API 69.0+ removes the app's
   * existing site link (including one made in Setup), so callers should require it for CLWR.
   */
  site: Schema.optionalKey(Schema.String.check(lightningOutSiteCheck))
});
interface LightningOutBaseOptions extends TemplateOptions, Types.Mutable<typeof lightningOutBase.Type> {}

const lightningOutAuthenticated = Schema.Struct({
  runtime: Schema.Literals(LIGHTNING_OUT_RUNTIMES),
  /** Required explicit http(s) origins for external host pages that embed the app. */
  hostDomains: stringArray,
  /** Required External Client Application (OAuth) settings. */
  eca: lightningOutEca,
  /** CLWR only. 'authenticated' (default); LWR_CORE is always authenticated. */
  access: Schema.optionalKey(Schema.Literals(LIGHTNING_OUT_ACCESS_MODES))
});
/** Authenticated Lightning Out options; required fields preserve the existing public contract. */
export interface LightningOutOptions
  extends LightningOutBaseOptions, Types.Mutable<typeof lightningOutAuthenticated.Type> {}

const lightningOutGuest = Schema.Struct({
  runtime: Schema.Literal('CLWR'),
  access: Schema.Literal('guest'),
  /** Optional explicit http(s) embed origins; when supplied, they populate <allowedDomains>. */
  hostDomains: Schema.optionalKey(stringArray),
  /** Ignored for guest access; no ECA files are emitted. */
  eca: Schema.optionalKey(lightningOutEca)
});
/** CLWR guest options; ECA and host domains are optional, and only the app file is emitted. */
export interface LightningOutGuestOptions
  extends LightningOutBaseOptions, Types.Mutable<typeof lightningOutGuest.Type> {}

export type LightningOutGeneratorOptions = LightningOutOptions | LightningOutGuestOptions;

const withLightningOutBase = Schema.fieldsAssign(lightningOutBase.pipe(withTemplateOptions).fields);
// Validate normalization without replacing the raw domains passed to the generator.
const withValidHostDomains = (domains: typeof lightningOutHostDomains) =>
  domains.pipe(
    Schema.decodeTo(stringArray, {
      decode: SchemaGetter.transformEffect((hosts) => Effect.as(normalizeHostDomainsEffect(hosts), hosts)),
      encode: SchemaGetter.passthrough()
    })
  );
const withLightningOutAuthentication = Schema.fieldsAssign({
  hostDomains: withValidHostDomains(lightningOutRequiredHostDomains),
  eca: lightningOutEca.pipe(
    Schema.fieldsAssign({
      contactEmail: Schema.mutableKey(Schema.String.check(lightningOutContactEmailCheck)),
      callbackUrl: Schema.mutableKey(Schema.String.check(lightningOutCallbackUrlCheck))
    })
  )
});
const lwrCoreOptions = lightningOutAuthenticated.pipe(
  withLightningOutBase,
  withLightningOutAuthentication,
  Schema.fieldsAssign({
    runtime: Schema.Literal('LWR_CORE'),
    access: Schema.optionalKey(Schema.Never),
    site: Schema.optionalKey(Schema.Never)
  })
);
const clwrAuthenticatedOptions = lightningOutAuthenticated.pipe(
  withLightningOutBase,
  withLightningOutAuthentication,
  Schema.fieldsAssign({
    runtime: Schema.Literal('CLWR'),
    access: Schema.optionalKey(Schema.Literal('authenticated'))
  })
);
const clwrGuestOptions = lightningOutGuest.pipe(
  withLightningOutBase,
  Schema.fieldsAssign({ hostDomains: Schema.optionalKey(withValidHostDomains(lightningOutHostDomains)) })
);
export const LightningOutOptionsSchema = Schema.Union([lwrCoreOptions, clwrAuthenticatedOptions, clwrGuestOptions]);

const lightningOutSelectors = Schema.Struct({
  options: Schema.Struct({
    runtime: lightningOutAuthenticated.fields.runtime,
    access: lightningOutAuthenticated.fields.access
  })
});
export function selectLightningOutOptionsSchema(request: unknown) {
  return Schema.decodeUnknownEffect(lightningOutSelectors, { errors: 'all' })(request).pipe(
    Effect.map(({ options: { runtime, access } }) =>
      runtime === 'LWR_CORE' ? lwrCoreOptions : access === 'guest' ? clwrGuestOptions : clwrAuthenticatedOptions
    )
  );
}

// The generator decodes the host domains to their canonical origins and filename tokens.
const siteSchema = Schema.Unknown.check(lightningOutSiteCheck);
const runtimeSchema = Schema.Literals(LIGHTNING_OUT_RUNTIMES).annotate({
  message: nls.localize('InvalidLightningOutRuntime', LIGHTNING_OUT_RUNTIMES.join(', '))
});
const accessMessage = nls.localize('InvalidLightningOutAccess', LIGHTNING_OUT_ACCESS_MODES.join(', '));
const accessSchema = Schema.Literals(LIGHTNING_OUT_ACCESS_MODES);
const isValidAccess = Schema.is(accessSchema);
const componentsSchema = Schema.Array(Schema.Unknown.check(lightningOutComponentCheck));
const normalizedHostDomainsSchema = Schema.Struct({
  origins: Schema.mutable(Schema.Array(Schema.String)),
  fileTokens: Schema.mutable(Schema.Array(Schema.String))
});
// The normalized origins need not round-trip: duplicates and spelling variants are discarded.
const withNormalizedHostDomains = (arraySchema: typeof lightningOutHostDomains) =>
  arraySchema.pipe(
    Schema.decodeTo(normalizedHostDomainsSchema, {
      decode: SchemaGetter.transformEffect(normalizeHostDomainsEffect),
      encode: SchemaGetter.transform(({ origins }) => origins)
    })
  );
const optionalHostDomainsSchema = Schema.optional(lightningOutHostDomains.pipe(withNormalizedHostDomains)).annotate({
  message: nls.localize('InvalidLightningOutHostDomainsType')
});
const nonEmptyHostDomainsSchema = lightningOutRequiredHostDomains.pipe(withNormalizedHostDomains);
const eca = Schema.Struct({
  name: ecaName,
  contactEmail: Schema.Unknown.check(lightningOutContactEmailCheck),
  callbackUrl: Schema.Unknown.check(lightningOutCallbackUrlCheck)
});
const sharedFields = {
  appName: lightningOutBase.fields.appName,
  components: Schema.optional(componentsSchema).annotate({
    message: nls.localize('InvalidLightningOutComponentsType')
  })
};
const clwrFields = {
  ...sharedFields,
  site: Schema.optional(siteSchema)
};
const forbidInLwrCore = (field: string) =>
  Schema.optionalKey(
    Schema.Undefined.annotate({
      message: nls.localize('InvalidLightningOutClwrOnly', field, 'LWR_CORE')
    })
  );
const lwrCoreSchema = Schema.Struct({
  ...sharedFields,
  runtime: Schema.Literal('LWR_CORE'),
  site: forbidInLwrCore('site'),
  access: forbidInLwrCore('access'),
  eca,
  hostDomains: nonEmptyHostDomainsSchema
});
const clwrAuthenticatedSchema = Schema.Struct({
  ...clwrFields,
  runtime: Schema.Literal('CLWR'),
  access: Schema.optional(Schema.Literal('authenticated')),
  eca,
  hostDomains: nonEmptyHostDomainsSchema
});
const clwrGuestSchema = Schema.Struct({
  ...clwrFields,
  runtime: Schema.Literal('CLWR'),
  access: Schema.Literal('guest'),
  hostDomains: optionalHostDomainsSchema
});
// Selectors are invalid; check independent fields without guessing the ECA requirements.
const invalidRuntimeOrAccessSchema = Schema.Struct({
  ...clwrFields,
  runtime: runtimeSchema,
  access: Schema.optional(accessSchema.annotate({ message: accessMessage })).annotate({ message: accessMessage }),
  hostDomains: optionalHostDomainsSchema
});
const formatIssues = SchemaIssue.makeFormatterDefault();

export function validateLightningOutOptions(options: LightningOutGeneratorOptions): NormalizedHostDomains {
  const { runtime, access } = options;
  const schema =
    runtime === 'LWR_CORE'
      ? lwrCoreSchema
      : runtime !== 'CLWR' || (access !== undefined && !isValidAccess(access))
        ? invalidRuntimeOrAccessSchema
        : access === 'guest'
          ? clwrGuestSchema
          : clwrAuthenticatedSchema;
  const result = Schema.decodeUnknownResult(schema, { errors: 'all' })(options);
  if (Result.isFailure(result)) {
    throw new Error(nls.localize('InvalidLightningOutDefinition', `\n${formatIssues(result.failure.issue)}`));
  }
  return result.success.hostDomains ?? { origins: [], fileTokens: [] };
}

/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import { Effect, Result, Schema, SchemaGetter, SchemaIssue } from 'effect';
import { URL } from 'node:url';
import { inspect } from 'node:util';
import { nls } from '../i18n/index.js';
import { NO_CONTROL_CHARS, contactEmailSchema } from './email.js';
import { withTemplateOptions, type TemplateOptions } from './generatorTypes.js';

/**
 * Runtimes supported by a Lightning Out 2.0 app.
 * Exposed so CLI plugins can derive their flag `options` list from a single source of truth.
 */
export const LIGHTNING_OUT_RUNTIMES = Object.freeze(['LWR_CORE', 'CLWR'] as const);
export type LightningOutRuntime = (typeof LIGHTNING_OUT_RUNTIMES)[number];
export const LIGHTNING_OUT_ACCESS_MODES = Object.freeze(['guest', 'authenticated'] as const);

/** 'guest' | 'authenticated' — derived from the runtime list so the two cannot drift. */
export type LightningOutAccess = (typeof LIGHTNING_OUT_ACCESS_MODES)[number];

const normalizedHostDomainsSchema = Schema.Struct({
  origins: Schema.Array(Schema.String).annotate({
    description: 'Canonical origins (scheme://host[:port]) for allowedDomains and CorsWhitelistOrigin urlPattern.'
  }),
  fileTokens: Schema.Array(Schema.String).annotate({
    description: 'Filesystem-safe token per origin, index-aligned with origins.'
  })
}).annotate({ description: 'Normalized host domains with index-aligned origin and file-token arrays.' });

export type NormalizedHostDomains = typeof normalizedHostDomainsSchema.Type;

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
const hostDomainsTypeMessage = nls.localize('InvalidLightningOutHostDomainsType');
const lightningOutHostDomains = Schema.Array(Schema.String.annotate({ message: hostDomainsTypeMessage })).annotate({
  message: hostDomainsTypeMessage
});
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

const ecaName = lightningOutDeveloperName('eca.name', 80);
const lightningOutEca = Schema.Struct({
  name: ecaName.annotate({ description: 'External Client App DeveloperName (maximum 80 characters).' }),
  contactEmail: Schema.String.annotate({ description: 'External Client App contact email.' }),
  callbackUrl: Schema.String.annotate({ description: 'Absolute HTTPS callback or redirect URL.' })
});
export type LightningOutEcaOptions = typeof lightningOutEca.Type;

const lightningOutBase = Schema.Struct({
  appName: lightningOutDeveloperName('appName', 64).annotate({
    description: 'LightningOutApp DeveloperName and applicationName (maximum 64 characters).'
  }),
  components: Schema.optionalKey(
    Schema.Array(
      Schema.String.check(
        Schema.makeFilter((value) =>
          /^[a-z][a-zA-Z0-9_]*[-:/][A-Za-z][A-Za-z0-9_-]*[A-Za-z0-9]$/.test(value.trim())
            ? undefined
            : nls.localize('InvalidLightningOutComponent', value)
        )
      )
    )
  ).annotate({
    description:
      'LWC or Aura component references. Checks the Aura-enabled Core format; org-specific Aura preferences are checked at deploy time.',
    examples: [['c/myComponent', 'c:MyComponent']]
  }),
  site: Schema.optionalKey(
    Schema.String.annotate({ message: nls.localize('InvalidLightningOutSiteName') }).check(
      Schema.isPattern(/\S/, { message: nls.localize('InvalidLightningOutSiteName') }),
      NO_CONTROL_CHARS.annotate({ message: nls.localize('InvalidLightningOutSiteName') }),
      Schema.makeFilter((value) => !LONE_SURROGATE_RE.test(value), {
        message: nls.localize('InvalidLightningOutSiteName')
      })
    )
  ).annotate({
    description:
      'CLWR Experience site name. Deployable at API 69.0+; omitting it can remove an existing site link on deployment.'
  })
});
type LightningOutBaseOptions = TemplateOptions & typeof lightningOutBase.Type;

/** Validate an LWC or Aura component reference, including surrounding whitespace. */
export const isValidComponentRef = Schema.is(lightningOutBase.fields.components.schema.value);

const lightningOutAuthenticated = Schema.Struct({
  runtime: Schema.Literals(LIGHTNING_OUT_RUNTIMES),
  hostDomains: Schema.Array(Schema.String).annotate({ description: 'HTTP(S) origins allowed to embed the app.' }),
  eca: lightningOutEca
    .pipe(
      Schema.fieldsAssign({
        contactEmail: lightningOutEca.fields.contactEmail.check(
          Schema.makeFilter((value) =>
            Schema.is(contactEmailSchema())(value) ? undefined : nls.localize('InvalidLightningOutContactEmail', value)
          )
        ),
        callbackUrl: lightningOutEca.fields.callbackUrl.check(
          Schema.makeFilter((value) =>
            Schema.is(
              Schema.String.check(
                Schema.isTrimmed(),
                NO_CONTROL_CHARS,
                Schema.makeFilter((url) => URL.parse(url)?.protocol === 'https:')
              )
            )(value)
              ? undefined
              : nls.localize('InvalidLightningOutCallbackUrl', value)
          )
        )
      })
    )
    .annotate({ description: 'External Client Application OAuth settings.' }),
  access: Schema.optionalKey(Schema.Literals(LIGHTNING_OUT_ACCESS_MODES)).annotate({
    description: 'CLWR access mode, defaulting to authenticated. LWR_CORE is always authenticated.'
  })
});
/** Authenticated Lightning Out options; required fields preserve the existing public contract. */
export type LightningOutOptions = LightningOutBaseOptions & typeof lightningOutAuthenticated.Type;

const lightningOutGuest = Schema.Struct({
  runtime: Schema.Literal('CLWR'),
  access: Schema.Literal('guest'),
  hostDomains: Schema.optionalKey(Schema.Array(Schema.String)).annotate({
    description: 'Optional HTTP(S) embed origins, emitted as allowedDomains.'
  }),
  eca: Schema.optionalKey(lightningOutEca).annotate({
    description: 'Ignored for guest access; no External Client App files are emitted.'
  })
});
/** CLWR guest options; ECA and host domains are optional, and only the app file is emitted. */
export type LightningOutGuestOptions = LightningOutBaseOptions & typeof lightningOutGuest.Type;

export type LightningOutGeneratorOptions = LightningOutOptions | LightningOutGuestOptions;

const withLightningOutBase = Schema.fieldsAssign(lightningOutBase.pipe(withTemplateOptions).fields);
// Validate normalization without replacing the raw domains passed to the generator.
const withValidHostDomains = (domains: typeof lightningOutHostDomains) =>
  domains.pipe(
    Schema.decodeTo(Schema.Array(Schema.String), {
      decode: SchemaGetter.transformEffect((hosts) => Effect.as(normalizeHostDomainsEffect(hosts), hosts)),
      encode: SchemaGetter.passthrough()
    })
  );
const withLightningOutAuthentication = Schema.fieldsAssign({
  hostDomains: withValidHostDomains(lightningOutRequiredHostDomains)
});
const lwrCoreOptions = lightningOutAuthenticated.pipe(
  withLightningOutBase,
  withLightningOutAuthentication,
  Schema.fieldsAssign({
    runtime: Schema.Literal('LWR_CORE'),
    access: Schema.optionalKey(
      Schema.Never.annotate({ message: nls.localize('InvalidLightningOutClwrOnly', 'access', 'LWR_CORE') })
    ),
    site: Schema.optionalKey(
      Schema.Never.annotate({ message: nls.localize('InvalidLightningOutClwrOnly', 'site', 'LWR_CORE') })
    )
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
  Schema.fieldsAssign({
    hostDomains: Schema.optionalKey(withValidHostDomains(lightningOutHostDomains)),
    eca: Schema.optional(Schema.Unknown)
  })
);
export const LightningOutOptionsSchema = Schema.Union([lwrCoreOptions, clwrAuthenticatedOptions, clwrGuestOptions]);

const lightningOutSelectors = Schema.Struct({
  options: Schema.Struct({
    runtime: Schema.optional(Schema.Unknown),
    access: Schema.optional(Schema.Unknown)
  })
});
export function selectLightningOutOptionsSchema(request: unknown) {
  const selector = Schema.decodeUnknownResult(lightningOutSelectors)(request);
  if (Result.isFailure(selector)) return invalidAuthenticatedOptions;
  const { runtime, access } = selector.success.options;
  if (runtime === 'LWR_CORE') return lwrCoreOptions;
  if (runtime === 'CLWR' && access === 'guest') return clwrGuestOptions;
  if (runtime === 'CLWR' && (access === undefined || access === 'authenticated')) return clwrAuthenticatedOptions;
  return access === 'guest' || (access !== undefined && !isValidAccess(access))
    ? invalidGuestOptions
    : invalidAuthenticatedOptions;
}

// The generator decodes the host domains to their canonical origins and filename tokens.
const runtimeSchema = Schema.Literals(LIGHTNING_OUT_RUNTIMES).annotate({
  message: nls.localize('InvalidLightningOutRuntime', LIGHTNING_OUT_RUNTIMES.join(', '))
});
const accessMessage = nls.localize('InvalidLightningOutAccess', LIGHTNING_OUT_ACCESS_MODES.join(', '));
const accessSchema = Schema.Literals(LIGHTNING_OUT_ACCESS_MODES);
const isValidAccess = Schema.is(accessSchema);
const invalidGuestOptions = clwrGuestOptions.pipe(
  Schema.fieldsAssign({
    runtime: runtimeSchema,
    access: Schema.optional(accessSchema.annotate({ message: accessMessage })).annotate({ message: accessMessage })
  })
);
const invalidAuthenticatedOptions = lightningOutAuthenticated.pipe(
  withLightningOutBase,
  withLightningOutAuthentication,
  Schema.fieldsAssign({
    runtime: runtimeSchema,
    access: Schema.optional(accessSchema.annotate({ message: accessMessage })).annotate({ message: accessMessage })
  })
);
const componentsSchema = Schema.Array(
  Schema.Unknown.check(
    Schema.makeFilter((value) =>
      isValidComponentRef(value) ? undefined : nls.localize('InvalidLightningOutComponent', display(value))
    )
  )
);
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
  contactEmail: Schema.Unknown.check(
    Schema.makeFilter((value) =>
      Schema.is(lightningOutAuthenticated.fields.eca.fields.contactEmail)(value)
        ? undefined
        : nls.localize('InvalidLightningOutContactEmail', display(value))
    )
  ),
  callbackUrl: Schema.Unknown.check(
    Schema.makeFilter((value) =>
      Schema.is(lightningOutAuthenticated.fields.eca.fields.callbackUrl)(value)
        ? undefined
        : nls.localize('InvalidLightningOutCallbackUrl', display(value))
    )
  )
});
const sharedFields = {
  appName: lightningOutBase.fields.appName,
  components: Schema.optional(componentsSchema).annotate({
    message: nls.localize('InvalidLightningOutComponentsType')
  })
};
const clwrFields = {
  ...sharedFields,
  site: Schema.optional(lightningOutBase.fields.site.schema).annotate({
    message: nls.localize('InvalidLightningOutSiteName')
  })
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

/** Format schema issues using the v66 Promise API's Lightning Out messages. */
export function formatLightningOutValidationError(error: Schema.SchemaError, input: unknown): Error {
  const issues = SchemaIssue.makeFormatterStandardSchemaV1()(error.issue).issues;
  const isRecord = Schema.is(Schema.Record(Schema.String, Schema.Unknown));
  const options = isRecord(input) ? input : {};
  const ecaInput = isRecord(options.eca) ? options.eca : {};
  const missing = new Set<string>();
  const messages: { field: string; message: string }[] = [];
  const missingOrder = ['appName', 'eca.name', 'runtime', 'hostDomains', 'eca.contactEmail', 'eca.callbackUrl'];

  for (const issue of issues) {
    const field =
      issue.path
        ?.slice(1)
        .map((segment) => String(typeof segment === 'object' ? segment.key : segment))
        .join('.') ?? '';
    if (field === 'eca' && (issue.message === 'Missing key' || !isRecord(options.eca))) {
      ['eca.name', 'eca.contactEmail', 'eca.callbackUrl'].forEach((name) => missing.add(name));
      continue;
    }
    const value = field.startsWith('eca.') ? ecaInput[field.slice(4)] : options[field];
    const nullish = value === null || value === undefined;
    const emptyText = typeof value === 'string' && value.trim() === '';
    const emptyHosts = field === 'hostDomains' && Array.isArray(value) && value.length === 0;
    if (missingOrder.includes(field) && (issue.message === 'Missing key' || nullish || emptyText || emptyHosts)) {
      missing.add(field);
      if (issue.message === 'Missing key' || nullish || value === '' || emptyHosts) continue;
    }
    const component: unknown =
      field.startsWith('components.') && Array.isArray(options.components)
        ? options.components[Number(field.slice('components.'.length))]
        : undefined;
    const message =
      field.startsWith('components.') && issue.message === 'Expected string'
        ? nls.localize('InvalidLightningOutComponent', display(component))
        : issue.message;
    messages.push({ field, message });
  }

  const messageOrder = [
    'appName',
    'eca.name',
    'runtime',
    'hostDomainsType',
    ...(options.runtime === 'LWR_CORE' ? ['site', 'access'] : ['access', 'site']),
    'eca.contactEmail',
    'eca.callbackUrl',
    'components',
    'hostDomains'
  ];
  const orderOf = ({ field, message }: (typeof messages)[number]) => {
    const name = field.startsWith('components.')
      ? 'components'
      : field.split('.')[0] === 'hostDomains'
        ? 'hostDomains'
        : field;
    const key = name === 'hostDomains' && message === hostDomainsTypeMessage ? 'hostDomainsType' : name;
    const index = messageOrder.indexOf(key);
    return index < 0 ? messageOrder.length : index;
  };
  const messagesInOrder = [
    ...(missing.size
      ? [nls.localize('MissingLightningOutInputs', missingOrder.filter((field) => missing.has(field)).join(', '))]
      : []),
    ...messages.toSorted((a, b) => orderOf(a) - orderOf(b)).map(({ message }) => message)
  ];
  return new Error(nls.localize('InvalidLightningOutDefinition', `\n  - ${messagesInOrder.join('\n  - ')}`));
}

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

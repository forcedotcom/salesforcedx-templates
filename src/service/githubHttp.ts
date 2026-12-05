/*
 * Copyright (c) 2026, salesforce.com, inc.
 * All rights reserved.
 * Licensed under the BSD 3-Clause license.
 * For full license text, see LICENSE.txt file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import * as NodeHttpClient from '@effect/platform-node/NodeHttpClient';
import * as Undici from '@effect/platform-node/Undici';
import * as Config from 'effect/Config';
import * as ConfigProvider from 'effect/ConfigProvider';
import * as Duration from 'effect/Duration';
import * as Effect from 'effect/Effect';
import * as Headers from 'effect/http/Headers';
import * as HttpClient from 'effect/http/HttpClient';
import type * as HttpClientError from 'effect/http/HttpClientError';
import * as Layer from 'effect/Layer';
import * as Option from 'effect/Option';
import * as Predicate from 'effect/Predicate';
import * as Result from 'effect/Result';
import * as Schedule from 'effect/Schedule';
import * as Schema from 'effect/Schema';

const transientTransport = Schema.Struct({
  code: Schema.Literals([
    'ETIMEDOUT',
    'ECONNRESET',
    'EADDRINUSE',
    'ECONNREFUSED',
    'EPIPE',
    'ENOTFOUND',
    'ENETUNREACH',
    'EAI_AGAIN',
    'UND_ERR_CONNECT_TIMEOUT',
    'UND_ERR_HEADERS_TIMEOUT',
    'UND_ERR_SOCKET'
  ])
});

const proxyConfig = (name: string, alias: string) =>
  Config.String(name).pipe(Config.orElse(() => Config.String(alias)));

// Select raw strings before interpreting URLs; an explicit empty setting stops fallback.
const httpProxyConfig = proxyConfig('http_proxy', 'HTTP_PROXY').pipe(
  Config.orElse(() => proxyConfig('all_proxy', 'ALL_PROXY'))
);

const proxyWithProtocol = (proxy: string | undefined, protocol: 'http' | 'https') =>
  Predicate.isUndefined(proxy) || proxy === '' || proxy.includes('://') ? proxy : `${protocol}://${proxy}`;

class GithubProxyError extends Schema.TaggedError<GithubProxyError>()('GithubProxyError', {
  message: Schema.String,
  cause: Schema.Defect()
}) {}

const proxyOptions = Config.all({
  httpProxy: httpProxyConfig.pipe(Config.option, Config.map(Option.getOrUndefined)),
  httpsProxy: proxyConfig('https_proxy', 'HTTPS_PROXY').pipe(
    Config.orElse(() => httpProxyConfig),
    Config.option,
    Config.map(Option.getOrUndefined)
  )
}).pipe(
  Config.map(({ httpProxy, httpsProxy }) => ({
    httpProxy: proxyWithProtocol(httpProxy, 'http'),
    // Empty HTTPS settings retain Undici's HTTP fallback, normalized for the HTTPS destination.
    httpsProxy: proxyWithProtocol(httpsProxy === '' ? httpProxy : httpsProxy, 'https')
  }))
);

export const githubHttpLayer = NodeHttpClient.layerUndiciNoDispatcher.pipe(
  Layer.provide(
    Layer.effect(
      NodeHttpClient.Dispatcher,
      Effect.acquireRelease(
        Effect.suspend(() => proxyOptions.parse(ConfigProvider.fromEnv({ preserveEmptyStrings: true }))).pipe(
          Effect.flatMap((options) =>
            Effect.try({
              try: () => new Undici.EnvHttpProxyAgent(options),
              catch: (cause) => new GithubProxyError({ message: 'Cannot configure GitHub HTTP proxy', cause })
            })
          )
        ),
        (dispatcher) => Effect.promise(() => dispatcher.destroy())
      )
    )
  )
);

// Retry only the GET request/header phase, never body consumption or filesystem writes.
export const getGithub = Effect.fn('GithubHttp.get')(function* (url: string) {
  return yield* (yield* HttpClient.HttpClient).pipe(
    HttpClient.followRedirects(10),
    HttpClient.filterStatusOk,
    HttpClient.retry({
      times: 2,
      schedule: Schedule.exponential(Duration.seconds(1)).pipe(
        Schedule.modifyDelay(
          ({ input, duration, now }: Schedule.Metadata<Duration.Duration, HttpClientError.HttpClientError>) => {
            const retryAfter = input.response?.headers['retry-after'];
            return Effect.succeed(
              Predicate.isUndefined(retryAfter)
                ? duration
                : Headers.parseRetryAfter(retryAfter).pipe(
                    Result.match({
                      onFailure: () => duration,
                      onSuccess: (value) => Duration.max(duration, Headers.retryAfterDelay(value, now))
                    })
                  )
            );
          }
        )
      ),
      while: (error) =>
        (error.reason._tag === 'StatusCodeError' &&
          ([408, 429, 500, 502, 503, 504, 521, 522, 524].includes(error.reason.response.status) ||
            (error.reason.response.status === 413 &&
              Predicate.isNotUndefined(error.reason.response.headers['retry-after'])))) ||
        (error.reason._tag === 'TransportError' && Schema.is(transientTransport)(error.reason.cause))
    }),
    (client) => client.get(url, { headers: { 'user-agent': '@salesforce/templates' } })
  );
});

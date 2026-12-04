/* eslint header/header: off */
/*---------------------------------------------------------------------------------------------
 *  Copyright (c) 2021 Vercel, Inc. All rights reserved.
 *  Licensed under the MIT License. See OSSREADME.json in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

/**
 * The following implementation are adapted from create-next-app
 * See https://github.com/vercel/next.js for more information
 */

import * as NodeFileSystem from '@effect/platform-node/NodeFileSystem';
import * as crypto from 'crypto';
import * as Effect from 'effect/Effect';
import * as HttpClientResponse from 'effect/http/HttpClientResponse';
import * as Layer from 'effect/Layer';
import * as Predicate from 'effect/Predicate';
import * as Schema from 'effect/Schema';
import * as SchemaGetter from 'effect/SchemaGetter';
import * as SchemaIssue from 'effect/SchemaIssue';
import * as nodeFs from 'fs';
import * as os from 'node:os';
import * as path from 'path';
import { nls } from '../i18n/index.js';
import { extractGithubZip } from './extractGithubZip.js';
import { getGithub, githubHttpLayer } from './githubHttp.js';

class GithubRepoError extends Schema.TaggedError<GithubRepoError>()('GithubRepoError', { message: Schema.String }) {}

const defaultBranch = Schema.Struct({ default_branch: Schema.NonEmptyString });

const repoSegments = Schema.Union([
  Schema.Tuple([Schema.Literal(''), Schema.NonEmptyString, Schema.NonEmptyString]),
  Schema.TupleWithRest(
    Schema.Tuple([
      Schema.Literal(''),
      Schema.NonEmptyString,
      Schema.NonEmptyString,
      Schema.Literal('tree'),
      Schema.NonEmptyString
    ]),
    [Schema.String]
  )
]);

const repoInfo = Schema.Struct({
  username: Schema.NonEmptyString,
  name: Schema.NonEmptyString,
  branch: Schema.UndefinedOr(Schema.NonEmptyString),
  filePath: Schema.UndefinedOr(Schema.NonEmptyString)
});

const githubRepoUrl = Schema.URL.check(
  Schema.makeFilter((url) =>
    url.protocol === 'https:' ? undefined : nls.localize('customTemplatesShouldUseHttpsProtocol', `"${url.protocol}"`)
  ),
  Schema.makeFilter((url) =>
    url.hostname === 'github.com' ? undefined : nls.localize('customTemplatesSupportsGitHubOnly', url.href)
  )
).pipe(
  Schema.decodeTo(Schema.Struct({ repoUri: Schema.URL, info: repoInfo }), {
    decode: SchemaGetter.transformEffect((repoUri) =>
      Schema.decodeUnknownEffect(repoSegments)(repoUri.pathname.split('/')).pipe(
        Effect.map(([, username, name, , branch, ...file]) => ({
          repoUri,
          info: { username, name, branch, filePath: file.join('/') || undefined }
        })),
        Effect.mapError(
          () => new SchemaIssue.InvalidValue({ message: nls.localize('customTemplatesInvalidRepoUrl', repoUri.href) })
        )
      )
    ),
    encode: SchemaGetter.transform(({ repoUri }) => repoUri)
  })
);

const SFDX_STATE_FOLDER = '.sfdx';

/**
 * The full system path to the preferred global state folder
 */
export const DIR = (): string => path.join(os.homedir(), SFDX_STATE_FOLDER);

/**
 * extract repo info from uri
 * @param repoUri uri to git repo
 */
const resolveRepoInfo = Effect.fn('Github.resolveRepoInfo')(function* ({ repoUri, info }: typeof githubRepoUrl.Type) {
  // For repos with no branch information, fetch default branch
  if (Predicate.isUndefined(info.branch)) {
    const { username, name } = info;
    return yield* getGithub(`https://api.github.com/repos/${username}/${name}`).pipe(
      Effect.filterOrFail(
        (response) => response.status === 200,
        () => new GithubRepoError({ message: nls.localize('customTemplatesCannotRetrieveDefaultBranch', repoUri.href) })
      ),
      Effect.flatMap(HttpClientResponse.schemaBodyJson(defaultBranch)),
      Effect.map(({ default_branch }) => ({ ...info, branch: default_branch })),
      Effect.mapError(
        () => new GithubRepoError({ message: nls.localize('customTemplatesCannotRetrieveDefaultBranch', repoUri.href) })
      )
    );
  }

  return { ...info, branch: info.branch };
});

export async function getRepoInfo(repoUri: URL): Promise<Effect.Success<ReturnType<typeof resolveRepoInfo>>> {
  const repo = await Schema.decodeUnknownEffect(githubRepoUrl)(repoUri).pipe(
    Effect.mapError((error) => new GithubRepoError({ message: error.message })),
    Effect.runPromise
  );
  return resolveRepoInfo(repo).pipe(Effect.scoped, Effect.provide(githubHttpLayer), Effect.runPromise);
}

/**
 * Returns a path to store custom templates from a Git repo
 * @param repoUri repository uri
 * @returns path to store custom templates
 */
export function getStoragePathForCustomTemplates(repoUri: URL): string {
  const folderHash = crypto.createHash('md5').update(repoUri.href).digest('hex');

  const customTemplatesPath = path.join(DIR(), 'custom-templates', folderHash);
  return customTemplatesPath;
}

const loadRepo = Effect.fn('Github.loadRepo')(function* (repo: typeof githubRepoUrl.Type) {
  const customTemplatesPath = getStoragePathForCustomTemplates(repo.repoUri);

  const { username, name, branch, filePath } = yield* resolveRepoInfo(repo);
  yield* extractGithubZip(
    (yield* getGithub(`https://codeload.github.com/${username}/${name}/zip/${branch}`)).stream,
    customTemplatesPath,
    filePath
  );
  return customTemplatesPath;
});

/**
 * Load custom templates Git repo. Currently only supports GitHub.
 * @param repoUri repo uri
 * @param forceLoadingRemoteRepo by default do not reload remote repo if the repo is already downloaded
 * @param fs node-fs-compatible object, defaults to node:fs
 * @returns path to the local storage location of the repo
 */
export async function loadCustomTemplatesGitRepo(
  repoUri: URL,
  forceLoadingRemoteRepo = false,
  fs: typeof nodeFs = nodeFs
): Promise<string> {
  const validatedRepoUri = await Schema.decodeUnknownEffect(githubRepoUrl)(repoUri).pipe(
    Effect.mapError((error) => new GithubRepoError({ message: error.message })),
    Effect.runPromise
  );
  const customTemplatesPath = getStoragePathForCustomTemplates(validatedRepoUri.repoUri);
  // Cache hits must not acquire an HTTP dispatcher or evaluate proxy configuration.
  if (fs.existsSync(customTemplatesPath) && !forceLoadingRemoteRepo) {
    return customTemplatesPath;
  }
  return loadRepo(validatedRepoUri).pipe(
    Effect.scoped,
    Effect.provide(Layer.mergeAll(githubHttpLayer, NodeFileSystem.layer)),
    Effect.runPromise
  );
}

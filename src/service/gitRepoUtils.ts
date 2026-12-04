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
import * as Schema from 'effect/Schema';
import * as nodeFs from 'fs';
import * as os from 'node:os';
import * as path from 'path';
import { nls } from '../i18n';
import { extractGithubZip } from './extractGithubZip';
import { getGithub, githubHttpLayer } from './githubHttp';

class GithubRepoError extends Schema.TaggedError<GithubRepoError>()('GithubRepoError', { message: Schema.String }) {}

const defaultBranch = Schema.Struct({ default_branch: Schema.NonEmptyString });

const githubRepoUrl = Schema.URL.check(
  Schema.makeFilter((url) =>
    url.protocol === 'https:' ? undefined : nls.localize('customTemplatesShouldUseHttpsProtocol', `"${url.protocol}"`)
  ),
  Schema.makeFilter((url) =>
    url.hostname === 'github.com' ? undefined : nls.localize('customTemplatesSupportsGitHubOnly', url.href)
  )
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
const resolveRepoInfo = Effect.fn('Github.resolveRepoInfo')(function* (repoUri: URL) {
  const [, username, name, t, branch, ...file] = repoUri.pathname.split('/');
  const filePath = `${file.join('/')}`;

  // For repos with no branch information, fetch default branch
  if (t === undefined) {
    return yield* getGithub(`https://api.github.com/repos/${username}/${name}`).pipe(
      Effect.filterOrFail(
        (response) => response.status === 200,
        () => new GithubRepoError({ message: nls.localize('customTemplatesCannotRetrieveDefaultBranch', repoUri.href) })
      ),
      Effect.flatMap(HttpClientResponse.schemaBodyJson(defaultBranch)),
      Effect.map((info) => ({ username, name, branch: info.default_branch, filePath })),
      Effect.mapError(
        () => new GithubRepoError({ message: nls.localize('customTemplatesCannotRetrieveDefaultBranch', repoUri.href) })
      )
    );
  }

  if (username && name && branch && t === 'tree') {
    return { username, name, branch, filePath };
  } else {
    return yield* new GithubRepoError({ message: nls.localize('customTemplatesInvalidRepoUrl', repoUri.href) });
  }
});

export function getRepoInfo(repoUri: URL): Promise<Effect.Success<ReturnType<typeof resolveRepoInfo>>> {
  return resolveRepoInfo(repoUri).pipe(Effect.scoped, Effect.provide(githubHttpLayer), Effect.runPromise);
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

const loadRepo = Effect.fn('Github.loadRepo')(function* (repoUri: typeof githubRepoUrl.Type) {
  const customTemplatesPath = getStoragePathForCustomTemplates(repoUri);

  const { username, name, branch, filePath } = yield* resolveRepoInfo(repoUri);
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
  const customTemplatesPath = getStoragePathForCustomTemplates(validatedRepoUri);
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

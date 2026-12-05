import * as NodeFileSystem from '@effect/platform-node/NodeFileSystem';
import {
  GitHub,
  githubFromToken,
  readIssueCommentEvent,
  allGitHubChecksSuccessful,
  findApprovedReviewOnHead
} from '@salesforce/octokit-effect';
import * as Effect from 'effect/Effect';
import { BOT_LOGIN, TEAM_ORG, TEAM_SLUG, isStandaloneAiAutoApprove } from './ai-auto-approve.mjs';

/** Validate the local event before constructing a client with the explicit bot credential. */
export const approveFromEvent = Effect.fn('approveFromEvent')(function* (environment: NodeJS.ProcessEnv) {
  const token = environment.IDEE_GH_TOKEN;
  const eventPath = environment.GITHUB_EVENT_PATH;
  if (!token) return yield* Effect.fail(new Error('IDEE_GH_TOKEN is required'));
  if (!eventPath) return yield* Effect.fail(new Error('GITHUB_EVENT_PATH is required'));
  const repository = environment.GITHUB_REPOSITORY;
  if (!repository || !/^[\w.-]+\/[\w.-]+$/.test(repository)) {
    return yield* Effect.fail(new Error('GITHUB_REPOSITORY must be owner/repo'));
  }
  const [owner, repo] = repository.split('/') as [string, string];
  const { comment, issue } = yield* readIssueCommentEvent(eventPath);
  if (
    !issue?.pull_request ||
    !Number.isSafeInteger(issue.number) ||
    issue.number <= 0 ||
    !comment?.user?.login ||
    !isStandaloneAiAutoApprove(comment.body)
  )
    return 'skip: invalid approval comment';
  const login = comment.user.login;
  const github = yield* githubFromToken(token);
  return yield* approvePullRequest(owner, repo, issue.number, login).pipe(Effect.provideService(GitHub, github));
});

const approvePullRequest = Effect.fn('approvePullRequest')(function* (
  owner: string,
  repo: string,
  pullNumber: number,
  login: string
) {
  const github = yield* GitHub;
  const pr = yield* github.pullRequest(owner, repo, pullNumber);
  if (!pr || pr.author?.login !== login || pr.state !== 'OPEN' || pr.isDraft || !pr.headRefOid) {
    return 'skip: pull request is not eligible';
  }
  if ((yield* github.teamMembership(TEAM_ORG, TEAM_SLUG, login)) !== 'active') return 'skip: inactive team member';
  // Independent reads, only after author/state and membership gates pass.
  const [reviews, combined, checks] = yield* Effect.all(
    [
      github.pullReviews(owner, repo, pullNumber),
      github.combinedStatus(owner, repo, pr.headRefOid),
      github.checkRuns(owner, repo, pr.headRefOid)
    ],
    { concurrency: 'unbounded' }
  );
  if (!allGitHubChecksSuccessful([...combined.statuses, ...checks])) return 'skip: CI is not green on head';
  if (findApprovedReviewOnHead(reviews, pr.headRefOid, BOT_LOGIN)) return 'skip: bot already approved this head';
  const current = yield* github.pullRequest(owner, repo, pullNumber);
  if (
    !current ||
    current.headRefOid !== pr.headRefOid ||
    current.state !== 'OPEN' ||
    current.isDraft ||
    current.author?.login !== login
  ) {
    return 'skip: pull request changed';
  }
  yield* github.createReview(
    owner,
    repo,
    pullNumber,
    pr.headRefOid,
    'APPROVE',
    'Approved by svc-idee-bot after `/ai-auto approve` from the PR author (@forcedotcom/ide-experience).'
  );
  return `approved ${owner}/${repo}#${pullNumber} at ${pr.headRefOid}`;
});

export const runApproval = (environment: NodeJS.ProcessEnv) =>
  Effect.runPromise(approveFromEvent(environment).pipe(Effect.provide(NodeFileSystem.layer)));

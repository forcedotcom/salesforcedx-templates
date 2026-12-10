# Publishing

This is a guide for publishing Templates to npm. Most contributors don't need to worry about publishing. Publishing can only be done by the Salesforce tooling team. Please contact us if there are changes that you'd like to publish.

Semantic merges to `main` create a GitHub release, which is then published to npm. The following steps are only when you need a manual release.

## Prerequisites

1. Publisher is a part of the GitHub team 'PDT'.

## Background

After feature/bug work has been QA'd and closed, it's time to prepare those changes for publishing.

`main` is the default and release branch. Until the v67 cutover, target v67 release preparation at `v67-modernization` and 66.x maintenance at `main`.

### v67 cutover (W-25145112)

1. Merge current `main` into the release-preparation branch. Merge that PR into `v67-modernization` with a merge commit to preserve `main` ancestry.
2. Keep [the cutover PR (#993)](https://github.com/forcedotcom/salesforcedx-templates/pull/993) draft until the final candidate passes tests, packed export and declaration checks, plugin-templates NUTs, and the VS Code bundle canary.
3. Squash-merge #993 into `main` with its conventional `feat:` title and a `BREAKING CHANGE:` footer in the squash commit body. The release workflow uses that footer to bump the current 66.x package version to `67.0.0`; leave the version in `package.json` to the release workflow.
4. Verify the GitHub release and `npm view @salesforce/templates@67.0.0 version`. Then retire `v67-modernization`. Remaining modernization work targets `main` and does not hold the release; the additive `./effect` export is for a later 67.x minor.

## Publishing to NPM

When a commit is merged to main, we will automatically create the github release, and then publish the changes to npm using our Github Actions. If that fails for any reason and you need to create a manual release, you can do so using the following workflow.

Publishing uses the reusable `npmPublish.yml` workflow with pnpm, the version pinned in `package.json`, and `pnpm install --frozen-lockfile` before building.

### Publish a release version manually

1. Navigate to the `Actions` tab in the repository
1. Under `Workflows` on the left side, select `manual release`.
1. Select `Run Workflow`, and ensure the newest version is published to npm once the workflow completes.
1. Any failures will notify the pdt release channel internally.

### Major version notes

Historically, the package version of the library has supplied the Salesforce API version to be used for creating the most up-to-date metadata for Salesforce components. This meant that we were not able to use semantic versioning to indicate a major, or breaking, change. The current version of the templates library is now configured so that the `salesforceApiVersion` field in the `package.json` will now indicate the version to use for Salesforce metadata.

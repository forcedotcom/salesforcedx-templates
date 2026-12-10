# GitHub custom templates

GitHub custom templates require Node 22.19 or newer. Downloads use Effect HTTP and stream ZIP entries directly into the template cache; no archive-wide buffer or temporary archive file is created. Public Promise APIs and cache/force behavior are unchanged. A `/tree/branch/path` URL extracts only that subtree. Subtree paths are percent-decoded once, then a single trailing slash is removed before safe-path validation. Repeated separators, traversal components, and malformed percent encoding are rejected.

Both default-branch metadata and archive requests honor `http_proxy`, `https_proxy`, `all_proxy`, and uppercase equivalents. Lowercase takes precedence, including explicitly empty values. HTTPS falls back to HTTP proxy settings, then ALL_PROXY. An empty HTTPS setting falls back to HTTP; an empty HTTP setting suppresses ALL_PROXY fallback. Undici handles `no_proxy`/`NO_PROXY` exclusions (lowercase wins, including empty); a plain hostname excludes both that host and its subdomains. `npm_config_*` proxy variables are not supported.

Selected nonempty proxy values without `://` inherit the destination protocol, matching the previous proxy resolver: HTTPS requests use `https://` (a TLS proxy), HTTP requests use `http://`. Explicit schemes and empty values are preserved. Invalid proxy configuration fails with a typed `GithubProxyError` retaining the constructor error as its cause. Cache hits do not construct an HTTP dispatcher or inspect proxy configuration.

GET request/header failures use at most two retries for transient transport errors and selected HTTP statuses, with exponential delays and Retry-After support. Body consumption and filesystem writes are never retried. GitHub's unauthenticated metadata rate limit still applies; an explicit `/tree/branch` URL avoids metadata lookup.

## Compatibility limits

- ZIP local-header decoding does not restore Unix metadata: symbolic links become ordinary files containing the target text; executable modes and modification times are lost. This is intended for template file trees, not a general tar replacement.
- Unsafe archive paths and existing output symbolic links are rejected. Caller-owned ancestors are trusted; extraction is not race-proof against concurrent local filesystem mutation.
- Failed extraction can leave partial output. Force reload does not remove stale files. No archive size limits or transactional replacement are added.
- The streaming ZIP API is experimental; Effect and platform-node are pinned together.

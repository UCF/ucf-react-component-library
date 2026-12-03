# Plan: distributing plugins through CI

A version tag on this repo builds every plugin. For each plugin that has a release repo and
whose built files changed, CI opens a pull request in that repo. Events is first.

## Flow

1. **Tag:** pushing a `v*` tag (for example `v1.0.0`) runs `.github/workflows/release.yml`. One
   tag covers the whole batch of components.
2. **Build job:**
    - `npm ci`, the tag against `package.json` (they must match), `npm test`,
      `npm run typecheck`, `npm run build`.
    - `node scripts/release-plugins.mjs matrix` lists the plugins with a `release` in their
      `plugin.json`. Plugins without one are skipped.
    - The built plugins are uploaded as an artifact.
3. **Distribute job,** run once per listed plugin:
    - Checks out the release repo's `branch` using the `RELEASE_REPOS_PAT` secret.
    - `node scripts/release-plugins.mjs stage {plugin} target` replaces `{folder}/` with the
      main PHP file and `build/`. The repo's own files are left alone.
    - **If the staged files match `branch`, it stops: no branch, no pull request.**
    - Otherwise it pushes `ucf-components/{tag}` and opens a pull request (a draft for a
      pre-release tag). The body links the tag, lists the blocks and warns if nothing requires
      `{folder}/{plugin}.php`.
4. **Merge:** someone reviews and merges the pull request in the release repo.
5. **Release:** the release repo's maintainers bump its version and publish a release, as they
   do today. For UCF-Events-Plugin, that triggers its Packagist rebuild.

## What counts as a change

- **The build is compared, not the source.** A tag after a change to the Card alone opens no
  pull request for events.
- **Some files go into every plugin:** `shared.php`, `base.css` (tokens and the component layer),
  `editor.css`. Changing them, or a dependency that's bundled, opens a pull request in every
  release repo.
- **The comparison is with `branch`, not the last pull request.** While one is unmerged, the
  next tag opens a second that includes it. Merge the newer and close the older.
- **Re-running a tag** updates its branch and its open pull request instead of opening another.
- **Block versions are a hash of their CSS,** with no package version in them, so a release
  doesn't change a plugin's files unless its build changed. Confirmed: two builds with different
  `package.json` versions give identical plugins.

## Versions

- **npm:** one semver for `@ucf/components`, in `package.json` and the tag.
- **WordPress:** each release repo keeps its own version. The pull request names the package
  version and lists the commits since the previous tag that touched a file its blocks import
  (traced from `hosts/wp/`, so a primitive counts only where it's used) or the shared files, so
  its maintainers can pick the bump.
- **Components:** no version of their own. See `docs/architecture.md`, "Versions".

## Built

- `.github/workflows/release.yml`.
- `release` in `plugins/ucf-events/plugin.json`: `UCF/UCF-Events-Plugin`, `develop`, `blocks`.
- `scripts/release-plugins.mjs` and its test. `scripts/plugins.cjs` reads `release`.
- `docs/architecture.md` ("Distribution") and `docs/todo.md` ("Release").

## To do before the first run

- **Token:** a fine-grained personal access token with Contents and Pull requests (read and
  write) on UCF-Events-Plugin only, in the secret `RELEASE_REPOS_PAT`. This matches UCF's
  Packagist trigger, which uses `PACKAGIST_REPO_PAT`. Note its expiry date.
- **Load the blocks:** UCF-Events-Plugin's `ucf-events.php` on `develop` requires
  `blocks/ucf-events.php`.
- **Requirements:** our blocks need WordPress 6.6 and PHP 8.1. Check that the sites running the
  plugin meet them before a release with the blocks goes out.
- **First run:** bump `package.json` to a pre-release (for example `0.1.1-alpha.1`) and push the
  matching tag. Check the draft pull request's files.

## Later

| Item                         | Notes                                                              |
| ---------------------------- | ------------------------------------------------------------------ |
| `ucf-content`, `ucf-degrees` | A `release` in each `plugin.json` once events works                |
| npm publish                  | Not in this job yet                                                |
| Version check                | Plugin headers against `package.json`, for plugins installed alone |
| GitHub App                   | The alternative to the token: org-owned, scoped and short-lived    |
| Changesets                   | Bump types and a changelog per pull request, for the package       |

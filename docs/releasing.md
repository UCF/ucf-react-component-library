# Releasing

How a version of this library reaches the WordPress plugins that ship it. What the release
does, and why, is in [architecture.md](architecture.md), "Distribution" and "Versions".

Publishing a GitHub release runs `.github/workflows/release.yml`. For each plugin with a
`release` in its `plugin.json`, it writes the build into that plugin's release repo and opens a
pull request against the repo's default branch, if the build changed. The release is reviewed
here, before it is published; the pull request delivers it. A tag pushed on its own, or a draft
release, runs nothing.

| Plugin        | Release repo                    | Folder    |
| ------------- | ------------------------------- | --------- |
| `ucf-content` | `UCF/ucf-content-blocks-plugin` | `blocks/` |
| `ucf-degrees` | `UCF/UCF-Degree-Search-Plugin`  | `blocks/` |
| `ucf-events`  | `UCF/UCF-Events-Plugin`         | `blocks/` |

The release is tested before it is published, in each release repo, through `npm run setup`
and `npm run deploy` (README, "Working against local sites"). The pull request shows the repo's
maintainers what changes; it isn't a second round of testing.

## Cutting a release

1. Set `version` in `package.json` and merge it.
1. Check out the merged commit and run `npm run deploy`. It must finish with no errors: every
   plugin went into its release repo. In WordPress, insert each changed block, save and reload,
   then check `wp.data.select( 'core/block-editor' ).getBlocks()` in the editor and the console
   for "Updated Block"; the front end renders invalid blocks too.
1. Under **Releases → Draft a new release**, create a tag named for that version (`v1.2.0` or
   `1.2.0`) on the merged commit and publish the release. Mark it **pre-release** to open draft
   pull requests.

    The build fails when the tag, less any leading `v`, and `package.json` disagree.

1. Under **Actions → Release**, the build job runs, then one distribute job per release repo.
   A plugin whose build didn't change ends with "No changes to {folder}/; no pull request."
1. Review and merge each pull request (below).

Re-running a release's workflow updates its branch (`ucf-components/{tag}`) and its open pull request in the defined plugin repo with that name.

## Merging a release pull request

The pull request names the tag, lists the blocks and lists the commits since the previous version
tag (with or without the `v`) that touched what the plugin's blocks are built from. A warning in it means the repo's main
file doesn't load the folder yet (see "Setting up a release repo").

1. Check out the pull request's branch in a development WordPress and activate the plugin.
2. Add each listed block, save and reload. Check
   `wp.data.select( 'core/block-editor' ).getBlocks()` in the editor and the console for
   "Updated Block"; the front end renders invalid blocks too. Check the plugin's own features
   still work (for UCF-Events-Plugin, the `[ucf-events]` shortcode and widget).
3. Merge it.
4. Release the repo as its maintainers do: bump its `Version:`, update its `readme.txt`, publish
   a GitHub release. For UCF-Events-Plugin, publishing the release rebuilds UCF's Packagist, and
   sites update through Composer.

**While one pull request is unmerged, the next release opens another** that includes it: it compares
with the default branch, not the last pull request. Merge the newer one and close the older.

**The folder is generated.** The next release overwrites any edit made to it in the release repo;
fix the source here.

## The token

The secret `RELEASE_REPOS_PAT` is a fine-grained personal access token that every distribute job
uses. GitHub's own token can't write to another repo.

- **Its account** needs write access to each release repo. Pull requests open as that account.
- **Resource owner:** UCF. **Repository access:** only the release repos.
- **Repository permissions:** Contents and Pull requests, read and write.

To create it: **Settings → Developer settings → Personal access tokens → Fine-grained tokens →
Generate new token** on that account, then save it here under **Settings → Secrets and variables
→ Actions** as `RELEASE_REPOS_PAT`. If the UCF org requires approval, an org owner approves it
under **Settings → Personal access tokens → Pending requests**.

**When it expires, every distribute job fails** at checking out the release repo. Renew it on the
same account; the secret only changes if the value does.

## Setting up a release repo

1. **Give the token access:** add the repo under the token's **Repository access**. Editing
   keeps its value, so the secret stays.
1. **Point the plugin at it:** add `release` to the plugin's `plugin.json` here.

    ```json
    {
    	"blocks": [ "event-list" ],
    	"release": { "repo": "UCF/UCF-Events-Plugin", "folder": "blocks" }
    }
    ```

    `folder` is one plain name. The release replaces that folder and nothing else in the repo.

1. **Load it from the repo's main file,** on its default branch:

    ```php
    /**
     * Blocks from ucf-react-component-library, written into blocks/ by its release workflow.
     * Skipped where WordPress or PHP is too old for them, or where the standalone
     * ucf-events blocks plugin already loaded them.
     */
    if (
    	file_exists( __DIR__ . '/blocks/ucf-events.php' )
    	&& version_compare( PHP_VERSION, '8.1', '>=' )
    	&& version_compare( get_bloginfo( 'version' ), '6.6', '>=' )
    	&& ! function_exists( 'ucf_events_event_list_settings' )
    ) {
    	require_once __DIR__ . '/blocks/ucf-events.php';
    }
    ```

    - `file_exists`: the line can merge before the first release pull request.
    - The versions: the blocks need PHP 8.1 and WordPress 6.6. An older site keeps the rest of
      the plugin, without the blocks.
    - `function_exists`: one of the loader's functions. A site with the standalone plugin's zip
      active (`npm run release:temp`) would otherwise fail with "Cannot redeclare".

WordPress reads plugin headers only in a plugin's top folder, so the loader's header doesn't
make a second plugin.

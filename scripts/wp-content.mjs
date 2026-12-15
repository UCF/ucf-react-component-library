/**
 * CONTEXT: the development WordPress that `npm run setup` fills and `npm run deploy` writes into.
 * Its wp-content folder is WP_CONTENT_DIR, set in .env (copy .env.example) or in the shell.
 *
 * Every plugin ships through its release repo (plugin.json `release`), so the development
 * WordPress holds those repos and the block theme, as git checkouts, and deploy writes each
 * build into its repo's folder: blocks are tested in the plugin they ship in.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/** The block theme every block is tested under. SYNC: docs/releasing.md, "Setting up". */
export const THEME = 'UCF/ucf-wordpress-block-theme';

/**
 * Check that a folder is a WordPress wp-content folder. Throws with a message saying what to fix.
 *
 * WHY strict: deploy deletes and replaces folders inside it.
 *
 * @param {string|undefined} dir      The configured WP_CONTENT_DIR.
 * @param {string|undefined} [oldDir] WP_PLUGINS_DIR, the setting it replaces, to point at it.
 * @return {string} The folder, resolved.
 */
export function checkContentDir( dir, oldDir ) {
	if ( ! dir ) {
		throw new Error(
			oldDir
				? 'WP_PLUGINS_DIR is replaced by WP_CONTENT_DIR. In .env, set WP_CONTENT_DIR to the wp-content folder that holds your plugins folder.'
				: 'WP_CONTENT_DIR is not set. Copy .env.example to .env and set it to a WordPress install’s wp-content folder.'
		);
	}
	if ( ! path.isAbsolute( dir ) ) {
		throw new Error(
			`WP_CONTENT_DIR must be an absolute path, not "${ dir }".`
		);
	}
	if ( ! existsSync( dir ) || ! statSync( dir ).isDirectory() ) {
		throw new Error( `WP_CONTENT_DIR "${ dir }" is not a folder.` );
	}
	for ( const folder of [ 'plugins', 'themes' ] ) {
		if ( ! existsSync( path.join( dir, folder ) ) ) {
			throw new Error(
				`WP_CONTENT_DIR "${ dir }" doesn’t look like a wp-content folder: it has no ${ folder }/ folder.`
			);
		}
	}
	return path.resolve( dir );
}

/**
 * A repo's name without its owner: the folder it is cloned into.
 *
 * @param {string} repo `owner/name`.
 * @return {string} `name`.
 */
export function repoName( repo ) {
	return repo.split( '/' ).pop();
}

/**
 * Where a repo is installed in a plugins or themes folder, matched by its name in any case.
 *
 * WHY any case: Composer and a git clone can name the same repo's folder differently.
 *
 * @param {string} parent A plugins or themes folder.
 * @param {string} repo   `owner/name`.
 * @return {string|null} Its folder, or null when it isn't installed.
 */
export function findInstalled( parent, repo ) {
	const name = repoName( repo ).toLowerCase();
	const found = readdirSync( parent ).find(
		( entry ) =>
			entry.toLowerCase() === name &&
			statSync( path.join( parent, entry ) ).isDirectory()
	);
	return found ? path.join( parent, found ) : null;
}

/**
 * Whether a release repo's main file requires the plugin's entry.
 *
 * SYNC: release.yml's pull request warning makes the same check.
 *
 * @param {string} pluginDir The release repo's installed folder.
 * @param {string} entry     `{folder}/{name}.php`.
 * @return {boolean} Whether a top-level PHP file names the entry.
 */
export function requiresEntry( pluginDir, entry ) {
	return readdirSync( pluginDir )
		.filter( ( file ) => file.endsWith( '.php' ) )
		.some( ( file ) =>
			readFileSync( path.join( pluginDir, file ), 'utf8' ).includes(
				entry
			)
		);
}

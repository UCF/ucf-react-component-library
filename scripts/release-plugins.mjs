/**
 * CONTEXT: puts built plugins into the GitHub repos they ship from. Run by
 * .github/workflows/release.yml on a version tag; each plugin's `release` in plugin.json names
 * its repo, base branch and folder.
 *
 *   node scripts/release-plugins.mjs matrix                  plugins to release, as JSON
 *   node scripts/release-plugins.mjs stage {plugin} {repo}   replace {repo}/{folder} with the build
 *
 * WHY a folder inside the repo, not its root: a release repo can be an existing plugin with its
 * own main file (UCF-Events-Plugin has its own ucf-events.php), which requires ours from there.
 */
import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { replaceFolder } from './deploy-shared.mjs';

const require = createRequire( import.meta.url );
const { getPlugins } = require( './plugins.cjs' );

// Left out of the release: plugin.json only tells the build what goes in.
const SKIP = new Set( [ 'plugin.json', '.DS_Store' ] );

/**
 * One entry per plugin that has a release repo, for a GitHub Actions matrix.
 *
 * @param {ReturnType<typeof getPlugins>} plugins From getPlugins().
 * @return {{ plugin: string, owner: string, repo: string, branch: string, folder: string, entry: string, blocks: string }[]}
 * What release.yml's distribute job runs once each.
 */
export function releaseMatrix( plugins ) {
	return plugins
		.filter( ( plugin ) => plugin.release )
		.map( ( { name, blocks, release } ) => {
			const [ owner, repo ] = release.repo.split( '/' );
			return {
				plugin: name,
				owner,
				repo,
				branch: release.branch,
				folder: checkFolder( release.folder, name ),
				// The file the release repo's own main file requires.
				entry: `${ release.folder }/${ name }.php`,
				blocks: blocks.join( ', ' ),
			};
		} );
}

/**
 * Refuse any folder that isn't one plain name.
 *
 * WHY: stage() deletes and replaces the folder, so `.`, `..` or a path would wipe the release
 * repo's own files.
 *
 * @param {string} folder The plugin's `release.folder`.
 * @param {string} name   The plugin, for the message.
 * @return {string} The folder, unchanged.
 */
function checkFolder( folder, name ) {
	if (
		typeof folder !== 'string' ||
		! /^[A-Za-z0-9_-]+$/.test( folder ) ||
		folder.startsWith( '.' )
	) {
		throw new Error(
			`plugins/${ name }/plugin.json: release.folder must be one folder name (letters, digits, - or _), not "${ folder }".`
		);
	}
	return folder;
}

/**
 * Replace the plugin's folder in a checked-out release repo with its build.
 *
 * @param {{ name: string, dir: string, release?: { folder: string } }} plugin  From getPlugins().
 * @param {string}                                                      repoDir The release repo's checkout.
 * @return {string} The folder written.
 */
export function stage( plugin, repoDir ) {
	if ( ! plugin.release ) {
		throw new Error(
			`plugins/${ plugin.name }/plugin.json has no release repo.`
		);
	}
	if ( ! existsSync( path.join( plugin.dir, 'build' ) ) ) {
		throw new Error(
			`plugins/${ plugin.name }/build/ is missing. Run \`npm run build:plugins\` first.`
		);
	}
	if ( ! existsSync( path.join( repoDir, '.git' ) ) ) {
		throw new Error( `${ repoDir } is not a git checkout.` );
	}

	const dest = path.join(
		repoDir,
		checkFolder( plugin.release.folder, plugin.name )
	);
	replaceFolder( dest, ( staging ) =>
		cpSync( plugin.dir, staging, {
			recursive: true,
			filter: ( src ) => ! SKIP.has( path.basename( src ) ),
		} )
	);
	return dest;
}

if ( process.argv[ 1 ] === fileURLToPath( import.meta.url ) ) {
	const [ command, name, repoDir ] = process.argv.slice( 2 );
	const plugins = getPlugins();

	if ( command === 'matrix' ) {
		console.log( JSON.stringify( releaseMatrix( plugins ) ) );
	} else if ( command === 'stage' && name && repoDir ) {
		const plugin = plugins.find( ( p ) => p.name === name );
		if ( ! plugin ) {
			throw new Error( `There is no plugin "${ name }" in plugins/.` );
		}
		console.log( `Staged ${ stage( plugin, path.resolve( repoDir ) ) }` );
	} else {
		console.error(
			'Usage: release-plugins.mjs matrix | stage {plugin} {repo-dir}'
		);
		process.exit( 1 );
	}
}

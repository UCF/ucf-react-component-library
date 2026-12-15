/**
 * CONTEXT: writes each built plugin into its release repo's folder in the development WordPress
 * (UCF-Events-Plugin/blocks/), as a release does. Run through deploy.mjs (`npm run deploy`,
 * `npm run deploy:watch`). `npm run setup` installs the release repos first.
 *
 * WHY only into release repos: testing happens in the plugin the blocks ship in, so there is no
 * standalone copy to test instead, or to collide with it.
 * WHY a symlinked folder is skipped: it already points at this repo's live build, and replacing
 * it would break that link.
 */
import { cpSync, existsSync, lstatSync } from 'node:fs';
import path from 'node:path';

import { replaceFolder } from './deploy-shared.mjs';
import { checkFolder } from './release-plugins.mjs';
import { findInstalled, repoName, requiresEntry } from './wp-content.mjs';

// Left out of the installed plugin: plugin.json only tells the build what goes in.
const SKIP = new Set( [ 'plugin.json', '.DS_Store' ] );

/**
 * Where a plugin deploys to, and what to tell the developer about it.
 *
 * @param {string}                                                       contentDir A folder checkContentDir() accepted.
 * @param {{ name: string, release?: { repo: string, folder: string } }} plugin     From getPlugins().
 * @return {{ dest: string|null, errors: string[], warnings: string[] }} The folder to write, or
 * null when there is nowhere to write it.
 */
export function destinationOf( contentDir, plugin ) {
	if ( ! plugin.release ) {
		return {
			dest: null,
			errors: [
				`plugins/${ plugin.name }/plugin.json has no release repo, so it has nowhere to go. Add a \`release\` (docs/releasing.md, "Setting up a release repo").`,
			],
			warnings: [],
		};
	}

	const installed = findInstalled(
		path.join( contentDir, 'plugins' ),
		plugin.release.repo
	);
	if ( ! installed ) {
		return {
			dest: null,
			errors: [
				`${ plugin.release.repo } isn’t installed (no plugins/${ repoName(
					plugin.release.repo
				) }/), so ${ plugin.name } wasn’t deployed. Run \`npm run setup\`.`,
			],
			warnings: [],
		};
	}

	const folder = checkFolder( plugin.release.folder, plugin.name );
	const entry = `${ folder }/${ plugin.name }.php`;
	return {
		dest: path.join( installed, folder ),
		errors: [],
		warnings: requiresEntry( installed, entry )
			? []
			: [
					`${ path.basename(
						installed
					) } doesn’t require ${ entry }, so its blocks won’t load. Add the loader from docs/releasing.md, "Setting up a release repo".`,
				],
	};
}

/**
 * Copy each plugin into its release repo's folder, replacing what is there.
 *
 * @param {string}                                                                      contentDir A folder checkContentDir() accepted.
 * @param {{ name: string, dir: string, release?: { repo: string, folder: string } }[]} plugins    From getPlugins().
 * @return {{ name: string, dest: string|null, result: 'copied' | 'skipped' | 'missing', errors: string[], warnings: string[] }[]}
 * What happened to each, with what the developer must fix.
 */
export function deployPlugins( contentDir, plugins ) {
	for ( const plugin of plugins ) {
		if ( ! existsSync( path.join( plugin.dir, 'build' ) ) ) {
			throw new Error(
				`plugins/${ plugin.name }/build/ is missing. Run \`npm run build:plugins\` first.`
			);
		}
	}

	return plugins.map( ( plugin ) => {
		const { dest, errors, warnings } = destinationOf( contentDir, plugin );
		const report = { name: plugin.name, dest, errors, warnings };

		if ( ! dest ) {
			return { ...report, result: 'missing' };
		}
		if ( existsSync( dest ) && lstatSync( dest ).isSymbolicLink() ) {
			return { ...report, result: 'skipped' };
		}

		replaceFolder( dest, ( staging ) =>
			cpSync( plugin.dir, staging, {
				recursive: true,
				filter: ( src ) => ! SKIP.has( path.basename( src ) ),
			} )
		);
		return { ...report, result: 'copied' };
	} );
}

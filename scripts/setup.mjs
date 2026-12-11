/**
 * CONTEXT: `npm run setup`. Installs what the development WordPress needs into WP_CONTENT_DIR, as
 * git checkouts: every plugin's release repo (plugin.json `release`) and the block theme. One
 * already there is checked, not replaced. `npm run deploy` then writes each build into its repo.
 *
 * It doesn't activate anything: it has no way into the WordPress, only its files.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import {
	THEME,
	checkContentDir,
	findInstalled,
	repoName,
	requiresEntry,
} from './wp-content.mjs';

const require = createRequire( import.meta.url );
const { getPlugins } = require( './plugins.cjs' );

/**
 * A GitHub repo's clone URL.
 *
 * @param {string} repo `owner/name`.
 * @return {string} Its HTTPS URL.
 */
export const githubUrl = ( repo ) => `https://github.com/${ repo }.git`;

/**
 * The `owner/name` a git remote URL points at, in lower case, for comparing.
 *
 * @param {string} url An HTTPS, SSH or local remote URL.
 * @return {string} `owner/name`.
 */
function remoteRepo( url ) {
	return url
		.trim()
		.replace( /\.git$/, '' )
		.split( /[/:]/ )
		.slice( -2 )
		.join( '/' )
		.toLowerCase();
}

/**
 * Install each release repo and the theme, or check the copy already there.
 *
 * @param {string}                                                         contentDir      A folder checkContentDir() accepted.
 * @param {{ name: string, release?: { repo: string, folder: string } }[]} plugins         From getPlugins().
 * @param {Object}                                                         [options]
 * @param {string}                                                         [options.theme] The theme's repo.
 * @param {(repo: string) => string}                                       [options.url]   A repo's clone URL.
 * @return {{ repo: string, dir: string, result: 'cloned' | 'found' | 'failed', errors: string[], warnings: string[] }[]}
 * What happened to each.
 */
export function setup(
	contentDir,
	plugins,
	{ theme = THEME, url = githubUrl } = {}
) {
	const wanted = [
		...plugins
			.filter( ( plugin ) => plugin.release )
			.map( ( plugin ) => ( {
				repo: plugin.release.repo,
				parent: 'plugins',
				entry: `${ plugin.release.folder }/${ plugin.name }.php`,
			} ) ),
		{ repo: theme, parent: 'themes' },
	];

	return wanted.map( ( { repo, parent, entry } ) => {
		const errors = [];
		const warnings = [];
		const parentDir = path.join( contentDir, parent );
		let dir = findInstalled( parentDir, repo );
		let result = 'found';

		if ( dir ) {
			let remote = '';
			try {
				remote = execFileSync(
					'git',
					[ '-C', dir, 'remote', 'get-url', 'origin' ],
					{ encoding: 'utf8', stdio: [ 'ignore', 'pipe', 'ignore' ] }
				);
			} catch {
				errors.push(
					`${ parent }/${ path.basename(
						dir
					) } isn’t a git checkout. Move it aside and run \`npm run setup\` again to clone ${ repo }.`
				);
			}
			if ( remote && remoteRepo( remote ) !== repo.toLowerCase() ) {
				errors.push(
					`${ parent }/${ path.basename(
						dir
					) } is a checkout of ${ remote.trim() }, not ${ repo }.`
				);
			}
		} else {
			dir = path.join( parentDir, repoName( repo ) );
			try {
				execFileSync( 'git', [ 'clone', '--quiet', url( repo ), dir ], {
					stdio: [ 'ignore', 'ignore', 'pipe' ],
				} );
				result = 'cloned';
			} catch ( error ) {
				return {
					repo,
					dir,
					result: 'failed',
					errors: [
						`Couldn’t clone ${ url( repo ) }: ${ String(
							error.stderr ?? error.message
						).trim() }`,
					],
					warnings,
				};
			}
		}

		if ( entry && ! errors.length && ! requiresEntry( dir, entry ) ) {
			warnings.push(
				`${ path.basename(
					dir
				) } doesn’t require ${ entry } yet, so its blocks won’t load. Add the loader from docs/releasing.md, "Setting up a release repo".`
			);
		}

		return { repo, dir, result, errors, warnings };
	} );
}

if ( process.argv[ 1 ] === fileURLToPath( import.meta.url ) ) {
	let contentDir;
	try {
		contentDir = checkContentDir(
			process.env.WP_CONTENT_DIR,
			process.env.WP_PLUGINS_DIR
		);
	} catch ( error ) {
		console.error( error.message );
		process.exit( 1 );
	}

	let failed = false;
	for ( const { repo, dir, result, errors, warnings } of setup(
		contentDir,
		getPlugins()
	) ) {
		const verb = {
			cloned: 'Cloned',
			found: 'Found',
			failed: 'Didn’t clone',
		};
		console.log( `${ verb[ result ] } ${ repo } in ${ dir }` );
		errors.forEach( ( message ) =>
			console.error( `  Error: ${ message }` )
		);
		warnings.forEach( ( message ) =>
			console.warn( `  Warning: ${ message }` )
		);
		failed ||= errors.length > 0;
	}

	console.log(
		'\nIn WordPress, activate those plugins and the theme, then run `npm run deploy`.'
	);
	process.exit( failed ? 1 : 0 );
}

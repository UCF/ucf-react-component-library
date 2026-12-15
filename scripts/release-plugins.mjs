/**
 * CONTEXT: puts built plugins into the GitHub repos they ship from. Run by
 * .github/workflows/release.yml on a published release; each plugin's `release` in plugin.json names
 * its repo and folder. Pull requests go to the repo's default branch.
 *
 *   node scripts/release-plugins.mjs matrix                  plugins to release, as JSON
 *   node scripts/release-plugins.mjs stage {plugin} {repo}   replace {repo}/{folder} with the build
 *   node scripts/release-plugins.mjs changes {plugin} {tag} {owner/repo} {git-dir}
 *                                                            the pull request's list of changes
 *
 * WHY a folder inside the repo, not its root: a release repo can be an existing plugin with its
 * own main file (UCF-Events-Plugin has its own ucf-events.php), which requires ours from there.
 */
import { execFileSync } from 'node:child_process';
import {
	cpSync,
	existsSync,
	readFileSync,
	readdirSync,
	statSync,
} from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { replaceFolder } from './deploy-shared.mjs';

const require = createRequire( import.meta.url );
const { root, getPlugins, componentDir } = require( './plugins.cjs' );

// Left out of the release: plugin.json only tells the build what goes in.
const SKIP = new Set( [ 'plugin.json', '.DS_Store' ] );

// What every plugin's build includes besides its blocks' code: shared.php, editor.css and
// base.css (tokens and the component layer).
// SYNC: webpack.config.js, the files copied into each plugin's build.
const SHARED_PATHS = [ 'plugins/shared', 'tokens' ];

// How a source file names another: `from '…'`, `import '…'`, `import( '…' )`, CSS `@import`.
const IMPORT =
	/(?:\bfrom|\bimport|@import)\s*\(?\s*(?:url\(\s*)?['"]([^'"]+)['"]/g;
const EXTENSIONS = [ '.ts', '.tsx', '.js', '.mjs', '.css', '.json' ];
// Never part of a build.
const NOT_BUILT = /(^|\/)tests\/|\.(stories|test)\.[jt]sx?$/;

/**
 * One entry per plugin that has a release repo, for a GitHub Actions matrix.
 *
 * @param {ReturnType<typeof getPlugins>} plugins From getPlugins().
 * @return {{ plugin: string, owner: string, repo: string, folder: string, entry: string, blocks: string }[]}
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
				folder: checkFolder( release.folder, name ),
				// The file the release repo's own main file requires.
				entry: `${ release.folder }/${ name }.php`,
				blocks: blocks.join( ', ' ),
			};
		} );
}

/**
 * The paths whose commits change a plugin's build: every source file its blocks import, its own
 * folder, and what every plugin shares.
 *
 * WHY by imports, not folders: a primitive changes a plugin only when one of its blocks uses
 * it, directly or through core (frame() renders primitives).
 *
 * @param {{ name: string, blocks: string[] }} plugin        From getPlugins().
 * @param {Object}                             options
 * @param {string}                             options.base  The repo root.
 * @param {(name: string) => string}           options.dirOf A component's name → its absolute folder.
 * @return {string[]} Git pathspecs, relative to the repo root.
 */
export function changePaths(
	plugin,
	{ base = root, dirOf = componentDir } = {}
) {
	const entries = plugin.blocks.map( ( block ) =>
		path.join( dirOf( block ), 'hosts/wp' )
	);
	return [
		...sourcesOf( entries, base ),
		`plugins/${ plugin.name }`,
		...SHARED_PATHS,
	];
}

/**
 * Every file in this repo reachable by imports from the files in `dirs`.
 *
 * WHY the block's hosts/wp/ files: they are the WordPress build's entries (block.json's scripts)
 * and what it copies (render.php and its PHP). The rest of a component counts only if they
 * import it, so its Puck config and stories don't.
 *
 * @param {string[]} dirs Folders whose files start the walk.
 * @param {string}   base The repo root; `@/` imports resolve here, and bare packages are skipped.
 * @return {string[]} Files relative to `base`, sorted.
 */
export function sourcesOf( dirs, base ) {
	const seen = new Set();
	const queue = dirs.flatMap( ( dir ) =>
		readdirSync( dir, { recursive: true } )
			.map( ( file ) => path.join( dir, file ) )
			.filter( ( file ) => statSync( file ).isFile() )
	);

	while ( queue.length ) {
		const file = queue.pop();
		const relative = path.relative( base, file );
		if ( seen.has( relative ) || NOT_BUILT.test( relative ) ) {
			continue;
		}
		seen.add( relative );
		if ( ! /\.(tsx?|jsx?|mjs|css)$/.test( file ) ) {
			continue;
		}
		for ( const [ , spec ] of readFileSync( file, 'utf8' ).matchAll(
			IMPORT
		) ) {
			const found = resolve( spec, file, base );
			if ( found ) {
				queue.push( found );
			}
		}
	}
	return [ ...seen ].sort();
}

/**
 * The file an import names, or null for a package or anything not found.
 *
 * @param {string} spec The import's specifier.
 * @param {string} from The importing file.
 * @param {string} base The repo root.
 * @return {string|null} An absolute file.
 */
function resolve( spec, from, base ) {
	let target;
	if ( spec.startsWith( '@/' ) ) {
		target = path.join( base, spec.slice( 2 ) );
	} else if ( spec.startsWith( '.' ) ) {
		target = path.resolve( path.dirname( from ), spec );
	} else {
		return null;
	}
	target = target.replace( /\?.*$/, '' );
	const candidates = [
		target,
		...EXTENSIONS.map( ( ext ) => target + ext ),
		...EXTENSIONS.map( ( ext ) => path.join( target, `index${ ext }` ) ),
	];
	return (
		candidates.find(
			( file ) => existsSync( file ) && statSync( file ).isFile()
		) ?? null
	);
}

/**
 * The pull request's list of changes: commits since the previous version tag (`v1.2.0` or `1.2.0`) that touched `paths`,
 * as Markdown.
 *
 * @param {Object}   options
 * @param {string}   options.tag    The tag being released.
 * @param {string}   options.repo   This repo, as `owner/name`, for links.
 * @param {string[]} options.paths  From changePaths().
 * @param {string}   options.gitDir A checkout of this repo with its history and tags.
 * @return {string} Markdown.
 */
export function changes( { tag, repo, paths, gitDir } ) {
	const git = ( ...args ) =>
		execFileSync( 'git', args, {
			cwd: gitDir,
			encoding: 'utf8',
			// WHY: describe's "No names found" on a first release is expected, not news.
			stdio: [ 'ignore', 'pipe', 'pipe' ],
		} ).trim();
	const url = `https://github.com/${ repo }`;

	let previous;
	try {
		previous = git(
			'describe',
			'--tags',
			'--abbrev=0',
			'--match',
			'v[0-9]*',
			'--match',
			'[0-9]*',
			`${ tag }^`
		);
	} catch {
		return 'The first release of these blocks.';
	}

	const commits = git(
		'log',
		'--no-merges',
		'--format=%H%x09%s',
		`${ previous }..${ tag }`,
		'--',
		...paths
	)
		.split( '\n' )
		.filter( Boolean )
		.map( ( line ) => {
			const [ sha, subject ] = line.split( '\t' );
			return `- ${ linkSafe( subject, repo ) } ([${ sha.slice(
				0,
				7
			) }](${ url }/commit/${ sha }))`;
		} );

	const since = `Since [${ previous }](${ url }/compare/${ previous }...${ tag }):`;
	return commits.length
		? [ since, '', ...commits ].join( '\n' )
		: `${ since } no commits touched these blocks. The build changed through a dependency or the build tools.`;
}

/**
 * A commit subject, safe to post in another repo.
 *
 * WHY: there, `#12` would link that repo's issue 12, and `@name` would notify someone.
 *
 * @param {string} subject A commit subject.
 * @param {string} repo    This repo, as `owner/name`.
 * @return {string} The subject, with issue numbers pointing here and mentions broken.
 */
function linkSafe( subject, repo ) {
	return subject
		.replace( /(^|[^\w/])#(\d+)/g, `$1${ repo }#$2` )
		.replace( /@(?=\w)/g, '@\u200b' );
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
export function checkFolder( folder, name ) {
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
	const [ command, name, ...rest ] = process.argv.slice( 2 );
	const [ repoDir ] = rest;
	const plugins = getPlugins();
	const pluginNamed = () => {
		const plugin = plugins.find( ( p ) => p.name === name );
		if ( ! plugin ) {
			throw new Error( `There is no plugin "${ name }" in plugins/.` );
		}
		return plugin;
	};

	if ( command === 'matrix' ) {
		console.log( JSON.stringify( releaseMatrix( plugins ) ) );
	} else if ( command === 'stage' && name && repoDir ) {
		console.log(
			`Staged ${ stage( pluginNamed(), path.resolve( repoDir ) ) }`
		);
	} else if ( command === 'changes' && name && rest.length === 3 ) {
		const [ tag, repo, gitDir ] = rest;
		console.log(
			changes( {
				tag,
				repo,
				gitDir,
				paths: changePaths( pluginNamed() ),
			} )
		);
	} else {
		console.error(
			'Usage: release-plugins.mjs matrix | stage {plugin} {repo-dir} | changes {plugin} {tag} {owner/repo} {git-dir}'
		);
		process.exit( 1 );
	}
}

/**
 * CONTEXT: builds every WordPress plugin under plugins/, one webpack config per plugin.
 *
 * The wp-scripts default finds blocks by searching one source folder for block.json files and
 * writes them all to one build folder. Here the blocks live in
 * components/{bucket}/{name}/hosts/wp/ and
 * are split across several plugins, so this keeps the default's loaders and plugins and
 * replaces only three things per plugin: the entries, the output folder, and what gets copied.
 *
 * Output, per plugin:
 *
 *   plugins/{plugin}/build/{component}/   block.json, its scripts and styles, render.php
 *   plugins/{plugin}/build/shared.php     from plugins/shared/
 * plugins/{plugin}/build/editor.css     from plugins/shared/: our blocks' text fields, editor only
 *   plugins/{plugin}/build/base.css       from dist/tokens/base-wp.css (run build:tokens first):
 *                                         tokens pointing at the theme, and the component layer
 *   plugins/{plugin}/build/library.json   this library's name and version, from package.json
 */
const path = require( 'node:path' );
const { readFileSync } = require( 'node:fs' );
const CopyWebpackPlugin = require( 'copy-webpack-plugin' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

const {
	BlockJsonPlugin,
	SCRIPT_FIELDS,
} = require( './scripts/block-json.cjs' );
const {
	root,
	componentDir,
	getPlugins,
	assertEveryBlockHasOnePlugin,
} = require( './scripts/plugins.cjs' );

const blockDir = ( name ) => path.join( componentDir( name ), 'hosts/wp' );

const readBlockJson = ( name ) =>
	JSON.parse( readFileSync( path.join( blockDir( name ), 'block.json' ) ) );

/**
 * `file:./index.tsx` in block.json becomes the entry `{name}/index`, built to
 * `build/{name}/index.js`.
 *
 * @param {string} name A component name.
 * @return {Object<string, string>} Webpack entries.
 */
function entriesFor( name ) {
	const blockJson = readBlockJson( name );

	return Object.fromEntries(
		SCRIPT_FIELDS.flatMap( ( field ) =>
			[].concat( blockJson[ field ] ?? [] )
		)
			.filter( ( value ) => value.startsWith( 'file:' ) )
			.map( ( value ) => {
				const file = value.slice( 'file:'.length );
				const base = path.basename( file ).replace( /\.[jt]sx?$/, '' );
				return [
					`${ name }/${ base }`,
					path.join( blockDir( name ), file ),
				];
			} )
	);
}

// WHY by name: wp-scripts requires its own copy of these classes, so `instanceof` against
// ours would not match. These two are what assume a single source folder.
const REPLACED = [ 'CopyPlugin', 'PhpFilePathsPlugin' ];

const plugins = getPlugins();
assertEveryBlockHasOnePlugin( plugins );

module.exports = plugins.map( ( plugin ) => ( {
	...defaultConfig,
	name: plugin.name,
	entry: Object.assign( {}, ...plugin.blocks.map( entriesFor ) ),
	output: {
		...defaultConfig.output,
		path: path.join( plugin.dir, 'build' ),
	},
	resolve: {
		...defaultConfig.resolve,
		// SYNC: `@/`, the repo root, as tsconfig.json `paths` defines it. WHY the key `@`:
		// webpack matches it only as `@` or `@/…`, never `@wordpress/…`.
		alias: { ...defaultConfig.resolve.alias, '@': root },
	},
	plugins: [
		...defaultConfig.plugins.filter(
			( p ) => p && ! REPLACED.includes( p.constructor.name )
		),
		// SYNC: scripts/block-json.cjs says why block.json isn't copied with the rest.
		new BlockJsonPlugin( {
			blocks: plugin.blocks,
			blockJsonOf: ( name ) =>
				path.join( blockDir( name ), 'block.json' ),
		} ),
		new CopyWebpackPlugin( {
			patterns: [
				...plugin.blocks.map( ( name ) => ( {
					from: path.join( blockDir( name ), '*.php' ),
					to: `${ name }/[name][ext]`,
					noErrorOnMissing: true,
				} ) ),
				{
					from: path.join( root, 'plugins/shared/shared.php' ),
					to: 'shared.php',
				},
				{
					from: path.join( root, 'plugins/shared/editor.css' ),
					to: 'editor.css',
				},
				{
					from: path.join( root, 'dist/tokens/base-wp.css' ),
					to: 'base.css',
				},
				// Shown under each block's description. SYNC: release.yml ignores this file when
				// it decides whether a plugin changed, or every release would change every plugin.
				{
					from: path.join( root, 'package.json' ),
					to: 'library.json',
					transform: ( content ) => {
						const { name, version } = JSON.parse(
							content.toString()
						);
						return JSON.stringify( { name, version } ) + '\n';
					},
				},
			],
		} ),
	],
} ) );

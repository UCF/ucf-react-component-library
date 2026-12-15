/**
 * CONTEXT: checks plugins/shared/shared.php, which the build copies into every plugin. With two
 * plugins active, WordPress loads two copies, and the second must not redeclare anything.
 *
 * FIX: the file once guarded itself with an early `return` when its function already existed.
 * PHP declares a file's top-level functions as it compiles the file, before that line runs, so
 * activating a second plugin was a fatal error ("Cannot redeclare
 * ucf_components_register_plugin()").
 *
 * Runs the real file with the PHP command line, with the few WordPress functions it calls
 * stubbed. Skipped where PHP isn't installed; CI has it.
 */
import { execFileSync } from 'node:child_process';
import {
	copyFileSync,
	mkdirSync,
	mkdtempSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, test } from 'vitest';

const repo = path.dirname( path.dirname( fileURLToPath( import.meta.url ) ) );

const hasPhp = ( () => {
	try {
		execFileSync( 'php', [ '-v' ], { stdio: 'ignore' } );
		return true;
	} catch {
		return false;
	}
} )();

let tmp;

beforeEach( () => {
	tmp = mkdtempSync( path.join( os.tmpdir(), 'ucf-shared-php-' ) );
} );

afterEach( () => {
	rmSync( tmp, { recursive: true, force: true } );
} );

test.skipIf( ! hasPhp )(
	'two plugins can each load their copy of shared.php',
	() => {
		// Two plugins' build folders, each with its own copy, as the build makes them.
		const copies = [ 'ucf-content', 'ucf-degrees' ].map( ( plugin ) => {
			const file = path.join( tmp, plugin, 'build', 'shared.php' );
			mkdirSync( path.dirname( file ), { recursive: true } );
			copyFileSync(
				path.join( repo, 'plugins/shared/shared.php' ),
				file
			);
			return file;
		} );

		const script = path.join( tmp, 'run.php' );
		writeFileSync(
			script,
			`<?php
define( 'ABSPATH', __DIR__ );
$GLOBALS['actions'] = 0;
function add_action() { $GLOBALS['actions']++; }
function add_filter() {}
function has_filter() { return false; }
function __( $text ) { return $text; }

foreach ( ${ JSON.stringify( copies ) } as $copy ) {
	require_once $copy;
	ucf_components_register_plugin( dirname( $copy ), 'https://example.test' );
}

echo json_encode( array( 'actions' => $GLOBALS['actions'] ) );
`
		);

		const output = execFileSync( 'php', [ script ], {
			encoding: 'utf8',
		} );

		// Each plugin registered its own blocks, block card style and stylesheet: three apiece.
		expect( JSON.parse( output ) ).toEqual( { actions: 6 } );
	}
);

// WHY: a standalone zip and the release repo's copy of the same plugin can both be active. The
// second must skip itself and warn admins, not fail with "Cannot redeclare".
test.skipIf( ! hasPhp )(
	'a plugin active twice loads once and warns about the second copy',
	() => {
		const copies = [ 'ucf-events', 'UCF-Events-Plugin/blocks' ].map(
			( folder ) => {
				const dir = path.join( tmp, folder );
				mkdirSync( path.join( dir, 'build' ), { recursive: true } );
				copyFileSync(
					path.join( repo, 'plugins/shared/shared.php' ),
					path.join( dir, 'build/shared.php' )
				);
				copyFileSync(
					path.join( repo, 'plugins/ucf-events/ucf-events.php' ),
					path.join( dir, 'ucf-events.php' )
				);
				return path.join( dir, 'ucf-events.php' );
			}
		);

		const script = path.join( tmp, 'twice.php' );
		writeFileSync(
			script,
			`<?php
error_reporting( E_ALL );
ini_set( 'display_errors', '1' );
define( 'ABSPATH', __DIR__ );
$GLOBALS['hooks'] = array();
function add_action( $hook, $callback ) { $GLOBALS['hooks'][ $hook ][] = $callback; }
function add_filter( $hook, $callback ) { add_action( $hook, $callback ); }
function has_filter() { return false; }
function plugins_url( $path, $file ) { return ''; }
function current_user_can( $capability ) { return true; }
function esc_html( $text ) { return htmlspecialchars( $text ); }
function __( $text ) { return $text; }
function plugin_basename( $file ) { return substr( $file, strlen( ${ JSON.stringify(
				realpathSync( tmp ) + '/'
			) } ) ); }

foreach ( ${ JSON.stringify( copies ) } as $copy ) {
	require $copy;
}

ob_start();
foreach ( $GLOBALS['hooks']['admin_notices'] ?? array() as $notice ) {
	$notice();
}
echo json_encode( array(
	'init'    => count( $GLOBALS['hooks']['init'] ),
	'notices' => trim( strip_tags( ob_get_clean() ) ),
) );
`
		);

		const output = execFileSync( 'php', [ script ], {
			encoding: 'utf8',
		} );

		// One copy's init actions: its blocks, and the editor settings.
		expect( JSON.parse( output ) ).toEqual( {
			init: 2,
			notices:
				'ucf-events is active twice. Running ucf-events/ucf-events.php; skipped UCF-Events-Plugin/blocks/ucf-events.php. Deactivate one of them.',
		} );
	}
);

// WHY: the description is where the inserter and the block sidebar show which plugin a block
// came from; a released build must name the plugin it sits in, not its own entry file.
test.skipIf( ! hasPhp )(
	'ends a block’s description with its plugin and library versions, and only its own blocks',
	() => {
		const plugins = path.join( tmp, 'plugins' );
		const build = path.join( plugins, 'UCF-Events-Plugin/blocks/build' );
		mkdirSync( path.join( build, 'event-list' ), { recursive: true } );
		writeFileSync(
			path.join( build, 'library.json' ),
			'{"name":"@ucf/components","version":"1.2.0"}'
		);
		writeFileSync(
			path.join( plugins, 'UCF-Events-Plugin/ucf-events.php' ),
			'<?php\n/*\nPlugin Name: UCF Events\nVersion: 2.1.6\n*/'
		);
		writeFileSync(
			path.join( plugins, 'UCF-Events-Plugin/blocks/ucf-events.php' ),
			'<?php\n/**\n * Plugin Name: UCF Event Blocks\n */'
		);

		const script = path.join( tmp, 'description.php' );
		writeFileSync(
			script,
			`<?php
define( 'ABSPATH', __DIR__ );
define( 'WP_PLUGIN_DIR', ${ JSON.stringify( plugins ) } );
$GLOBALS['filters'] = array();
function add_action() {}
function add_filter( $hook, $callback ) { $GLOBALS['filters'][ $hook ][] = $callback; }
function has_filter() { return false; }
function __( $text ) { return $text; }
function wp_normalize_path( $path ) { return $path; }
function wp_json_file_decode( $file, $options ) { return is_readable( $file ) ? json_decode( file_get_contents( $file ), true ) : null; }
function plugin_basename( $file ) { return substr( $file, strlen( WP_PLUGIN_DIR . '/' ) ); }
function get_file_data( $file, $headers ) {
	$data = array();
	foreach ( $headers as $key => $header ) {
		preg_match( '/' . $header . ':\\s*(.+)/', file_get_contents( $file ), $match );
		$data[ $key ] = isset( $match[1] ) ? trim( $match[1] ) : '';
	}
	return $data;
}
require_once ${ JSON.stringify(
				path.join( repo, 'plugins/shared/shared.php' )
			) };

ucf_components_register_plugin( ${ JSON.stringify( build ) }, 'https://example.test' );
$filter = $GLOBALS['filters']['block_type_metadata_settings'][0];
echo json_encode( array(
	'ours'   => $filter(
		array( 'description' => 'Upcoming events.' ),
		array( 'file' => ${ JSON.stringify( build ) } . '/event-list/block.json' )
	)['description'],
	'theirs' => $filter(
		array( 'description' => 'A paragraph.' ),
		array( 'file' => WP_PLUGIN_DIR . '/gutenberg/build/paragraph/block.json' )
	)['description'],
) );
`
		);

		expect(
			JSON.parse(
				execFileSync( 'php', [ script ], { encoding: 'utf8' } )
			)
		).toEqual( {
			ours: 'Upcoming events.\n\nUCF Events 2.1.6\n@ucf/components 1.2.0',
			theirs: 'A paragraph.',
		} );
	}
);

// WHY: two plugins each add the categories through their copy of shared.php. Each must appear
// once, first, and in the order Storybook groups them.
test.skipIf( ! hasPhp )(
	'adds the UCF categories once each, first, whatever already holds them',
	() => {
		const script = path.join( tmp, 'categories.php' );
		writeFileSync(
			script,
			`<?php
define( 'ABSPATH', __DIR__ );
function __( $text ) { return $text; }
require_once ${ JSON.stringify( path.join( repo, 'plugins/shared/shared.php' ) ) };

$once  = ucf_components_block_category( array( array( 'slug' => 'text' ) ) );
$twice = ucf_components_block_category( $once );
echo json_encode( array_column( $twice, 'slug' ) );
`
		);

		expect(
			JSON.parse(
				execFileSync( 'php', [ script ], { encoding: 'utf8' } )
			)
		).toEqual( [ 'ucf-content', 'ucf-live', 'ucf-interactive', 'text' ] );
	}
);

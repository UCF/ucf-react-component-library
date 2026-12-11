/**
 * CONTEXT: checks scripts/deploy-plugins.mjs and scripts/wp-content.mjs against throwaway folders:
 * that WP_CONTENT_DIR must be a wp-content folder, and that each plugin goes into its installed
 * release repo's folder and nowhere else.
 */
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { deployPlugins } from './deploy-plugins.mjs';
import { checkContentDir } from './wp-content.mjs';

let tmp;
let wpContent;
let plugins;

const RELEASE = { repo: 'UCF/UCF-Events-Plugin', folder: 'blocks' };
const LOADER = "<?php require_once __DIR__ . '/blocks/ucf-events.php';";

/**
 * A built plugin, as plugins/{name}/ looks after `npm run build:plugins`.
 *
 * @param {string} name      The plugin's folder name.
 * @param {string} version   Written into its PHP file, to tell copies apart.
 * @param {Object} [release] Its plugin.json `release`.
 * @return {{ name: string, dir: string, release?: Object }} As getPlugins() returns it.
 */
function makePlugin( name, version, release = RELEASE ) {
	const dir = path.join( tmp, 'repo/plugins', name );
	mkdirSync( path.join( dir, 'build' ), { recursive: true } );
	writeFileSync( path.join( dir, `${ name }.php` ), version );
	writeFileSync( path.join( dir, 'plugin.json' ), '{}' );
	writeFileSync( path.join( dir, 'build/index.js' ), version );
	return { name, dir, ...( release && { release } ) };
}

/**
 * The release repo, installed in WordPress.
 *
 * @param {string} [main]   Its main file's contents.
 * @param {string} [folder] Its folder's name.
 * @return {string} Its folder.
 */
function installReleaseRepo( main = LOADER, folder = 'UCF-Events-Plugin' ) {
	const dir = path.join( plugins, folder );
	mkdirSync( dir );
	writeFileSync( path.join( dir, 'ucf-events.php' ), main );
	return dir;
}

beforeEach( () => {
	tmp = mkdtempSync( path.join( os.tmpdir(), 'ucf-deploy-' ) );
	wpContent = path.join( tmp, 'wp-content' );
	plugins = path.join( wpContent, 'plugins' );
	mkdirSync( plugins, { recursive: true } );
	mkdirSync( path.join( wpContent, 'themes' ) );
} );

afterEach( () => {
	rmSync( tmp, { recursive: true, force: true } );
} );

describe( 'checkContentDir', () => {
	test( 'accepts a wp-content folder', () => {
		expect( checkContentDir( wpContent ) ).toBe( wpContent );
	} );

	test.each( [
		[ 'unset', () => undefined, /not set/ ],
		[ 'relative', () => 'wp-content', /absolute/ ],
		[ 'missing', () => path.join( tmp, 'nowhere' ), /not a folder/ ],
		[ 'a plugins folder', () => plugins, /no plugins\/ folder/ ],
	] )( 'refuses a folder that is %s', ( _, dir, message ) => {
		expect( () => checkContentDir( dir() ) ).toThrow( message );
	} );

	test( 'points at WP_CONTENT_DIR when only the old WP_PLUGINS_DIR is set', () => {
		expect( () => checkContentDir( undefined, plugins ) ).toThrow(
			/WP_PLUGINS_DIR is replaced by WP_CONTENT_DIR/
		);
	} );

	test( 'refuses a folder with no themes folder', () => {
		rmSync( path.join( wpContent, 'themes' ), { recursive: true } );
		expect( () => checkContentDir( wpContent ) ).toThrow(
			/no themes\/ folder/
		);
	} );
} );

describe( 'deployPlugins', () => {
	test( 'writes a plugin into its release repo’s folder, without plugin.json', () => {
		const repo = installReleaseRepo();

		const [ report ] = deployPlugins( wpContent, [
			makePlugin( 'ucf-events', 'v1' ),
		] );

		expect( report ).toEqual( {
			name: 'ucf-events',
			dest: path.join( repo, 'blocks' ),
			result: 'copied',
			errors: [],
			warnings: [],
		} );
		expect(
			readFileSync( path.join( repo, 'blocks/ucf-events.php' ), 'utf8' )
		).toBe( 'v1' );
		expect( existsSync( path.join( repo, 'blocks/plugin.json' ) ) ).toBe(
			false
		);
		expect(
			readFileSync( path.join( repo, 'ucf-events.php' ), 'utf8' )
		).toBe( LOADER );
	} );

	test( 'replaces the folder, dropping files the new build no longer has', () => {
		const repo = installReleaseRepo();
		mkdirSync( path.join( repo, 'blocks/build' ), { recursive: true } );
		writeFileSync( path.join( repo, 'blocks/build/stale.js' ), 'old' );

		deployPlugins( wpContent, [ makePlugin( 'ucf-events', 'v2' ) ] );

		expect( existsSync( path.join( repo, 'blocks/build/stale.js' ) ) ).toBe(
			false
		);
		expect( readdirSync( repo ).sort() ).toEqual( [
			'blocks',
			'ucf-events.php',
		] );
	} );

	test( 'finds the release repo whatever case its folder is', () => {
		installReleaseRepo( LOADER, 'ucf-events-plugin' );

		expect(
			deployPlugins( wpContent, [
				makePlugin( 'ucf-events', 'v1' ),
			] )[ 0 ].dest
		).toBe( path.join( plugins, 'ucf-events-plugin/blocks' ) );
	} );

	test( 'warns when the release repo doesn’t load the blocks', () => {
		installReleaseRepo( '<?php // no loader' );

		expect(
			deployPlugins( wpContent, [
				makePlugin( 'ucf-events', 'v1' ),
			] )[ 0 ].warnings
		).toEqual( [
			expect.stringMatching(
				/UCF-Events-Plugin doesn’t require blocks\/ucf-events\.php/
			),
		] );
	} );

	test( 'writes nothing, with an error, when the release repo isn’t installed', () => {
		const [ report ] = deployPlugins( wpContent, [
			makePlugin( 'ucf-events', 'v1' ),
		] );

		expect( report.result ).toBe( 'missing' );
		expect( report.errors ).toEqual( [
			expect.stringMatching(
				/UCF\/UCF-Events-Plugin isn’t installed .* Run `npm run setup`/
			),
		] );
		expect( readdirSync( plugins ) ).toEqual( [] );
	} );

	test( 'writes nothing, with an error, for a plugin with no release repo', () => {
		const [ report ] = deployPlugins( wpContent, [
			makePlugin( 'ucf-content', 'v1', null ),
		] );

		expect( report.result ).toBe( 'missing' );
		expect( report.errors ).toEqual( [
			expect.stringMatching( /has no release repo/ ),
		] );
		expect( readdirSync( plugins ) ).toEqual( [] );
	} );

	test( 'skips a folder that is symlinked into WordPress', () => {
		const plugin = makePlugin( 'ucf-events', 'v1' );
		const repo = installReleaseRepo();
		symlinkSync( plugin.dir, path.join( repo, 'blocks' ) );

		expect( deployPlugins( wpContent, [ plugin ] )[ 0 ].result ).toBe(
			'skipped'
		);
		expect( existsSync( path.join( plugin.dir, 'plugin.json' ) ) ).toBe(
			true
		);
	} );

	test( 'refuses before copying anything when a plugin isn’t built', () => {
		const repo = installReleaseRepo();
		const unbuilt = makePlugin( 'ucf-degrees', 'v1' );
		rmSync( path.join( unbuilt.dir, 'build' ), { recursive: true } );

		expect( () =>
			deployPlugins( wpContent, [
				makePlugin( 'ucf-events', 'v1' ),
				unbuilt,
			] )
		).toThrow( /ucf-degrees\/build\/ is missing/ );
		expect( existsSync( path.join( repo, 'blocks' ) ) ).toBe( false );
	} );
} );

/**
 * CONTEXT: checks scripts/release-plugins.mjs against throwaway folders: which plugins it
 * releases, and that staging replaces only the plugin's folder in the release repo.
 */
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { releaseMatrix, stage } from './release-plugins.mjs';

let tmp;
let repo;

/**
 * A built plugin, as plugins/{name}/ looks after `npm run build:plugins`.
 *
 * @param {string}  name    The plugin's folder name.
 * @param {Object=} release Its plugin.json `release`.
 * @return {{ name: string, dir: string, blocks: string[], release?: Object }} As getPlugins() returns it.
 */
function makePlugin( name, release ) {
	const dir = path.join( tmp, 'source/plugins', name );
	mkdirSync( path.join( dir, 'build' ), { recursive: true } );
	writeFileSync( path.join( dir, `${ name }.php` ), 'new' );
	writeFileSync( path.join( dir, 'plugin.json' ), '{}' );
	writeFileSync( path.join( dir, 'build/index.js' ), 'new' );
	return {
		name,
		dir,
		blocks: [ 'event-list' ],
		...( release && { release } ),
	};
}

beforeEach( () => {
	tmp = mkdtempSync( path.join( os.tmpdir(), 'release-plugins-' ) );
	repo = path.join( tmp, 'release-repo' );
	mkdirSync( path.join( repo, '.git' ), { recursive: true } );
	mkdirSync( path.join( repo, 'blocks/build' ), { recursive: true } );
	writeFileSync( path.join( repo, 'ucf-events.php' ), 'theirs' );
	writeFileSync( path.join( repo, 'blocks/stale.js' ), 'old' );
} );

afterEach( () => rmSync( tmp, { recursive: true, force: true } ) );

const RELEASE = {
	repo: 'UCF/UCF-Events-Plugin',
	branch: 'develop',
	folder: 'blocks',
};

describe( 'releaseMatrix', () => {
	test( 'lists only plugins with a release repo', () => {
		const matrix = releaseMatrix( [
			makePlugin( 'ucf-events', RELEASE ),
			makePlugin( 'ucf-content' ),
		] );
		expect( matrix ).toEqual( [
			{
				plugin: 'ucf-events',
				owner: 'UCF',
				repo: 'UCF-Events-Plugin',
				branch: 'develop',
				folder: 'blocks',
				entry: 'blocks/ucf-events.php',
				blocks: 'event-list',
			},
		] );
	} );

	test.each( [ '.', '..', '', 'a/b', '.github' ] )(
		'refuses the folder "%s"',
		( folder ) => {
			expect( () =>
				releaseMatrix( [
					makePlugin( 'ucf-events', { ...RELEASE, folder } ),
				] )
			).toThrow( /release\.folder/ );
		}
	);
} );

describe( 'stage', () => {
	test( 'replaces the folder and leaves the repo’s own files', () => {
		stage( makePlugin( 'ucf-events', RELEASE ), repo );

		expect(
			readFileSync( path.join( repo, 'blocks/ucf-events.php' ), 'utf8' )
		).toBe( 'new' );
		expect(
			readFileSync( path.join( repo, 'blocks/build/index.js' ), 'utf8' )
		).toBe( 'new' );
		expect( existsSync( path.join( repo, 'blocks/stale.js' ) ) ).toBe(
			false
		);
		expect( existsSync( path.join( repo, 'blocks/plugin.json' ) ) ).toBe(
			false
		);
		expect(
			readFileSync( path.join( repo, 'ucf-events.php' ), 'utf8' )
		).toBe( 'theirs' );
	} );

	test( 'refuses a plugin that isn’t built', () => {
		const plugin = makePlugin( 'ucf-events', RELEASE );
		rmSync( path.join( plugin.dir, 'build' ), { recursive: true } );
		expect( () => stage( plugin, repo ) ).toThrow( /build\/ is missing/ );
	} );

	test( 'refuses a folder that isn’t a git checkout', () => {
		rmSync( path.join( repo, '.git' ), { recursive: true } );
		expect( () =>
			stage( makePlugin( 'ucf-events', RELEASE ), repo )
		).toThrow( /not a git checkout/ );
	} );
} );

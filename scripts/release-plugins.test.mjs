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
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import {
	changePaths,
	changes,
	releaseMatrix,
	stage,
} from './release-plugins.mjs';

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

describe( 'changePaths', () => {
	let base;
	const file = ( name, contents = '' ) => {
		mkdirSync( path.dirname( path.join( base, name ) ), {
			recursive: true,
		} );
		writeFileSync( path.join( base, name ), contents );
	};

	beforeEach( () => {
		base = path.join( tmp, 'library' );
		file(
			'components/live/event-list/hosts/wp/index.tsx',
			"import { a } from '@wordpress/blocks';\nimport '../../style.css';\nimport { EventList } from '../../EventList';\nimport metadata from './block.json';"
		);
		file( 'components/live/event-list/hosts/wp/block.json', '{}' );
		file( 'components/live/event-list/hosts/wp/render.php' );
		file(
			'components/live/event-list/hosts/wp/edit.test.tsx',
			"import '@/components/primitives/button/Button';"
		);
		file(
			'components/live/event-list/hosts/puck/config.tsx',
			"import '@/core/hosts/puck/config';"
		);
		file(
			'components/live/event-list/tests/EventList.test.tsx',
			"import '@/components/primitives/button/Button';"
		);
		file(
			'components/live/event-list/style.css',
			"@import '@/components/primitives/heading/style.css';"
		);
		file(
			'components/live/event-list/EventList.tsx',
			"import { read } from '@/core/hosts/read-props.ts';\nimport { Heading } from '@/components/primitives/heading';\nconst later = () => import( './lazy' );"
		);
		file( 'components/live/event-list/lazy.ts' );
		file(
			'core/hosts/read-props.ts',
			"import { Paragraph } from '@/components/primitives/paragraph/Paragraph';"
		);
		file(
			'core/hosts/puck/config.tsx',
			"import '@/components/primitives/button/Button';"
		);
		file(
			'components/primitives/heading/index.ts',
			"export * from './Heading';"
		);
		file(
			'components/primitives/heading/Heading.tsx',
			"import { EventList } from '@/components/live/event-list/EventList';"
		);
		file( 'components/primitives/heading/style.css' );
		file( 'components/primitives/heading/Heading.stories.tsx' );
		file( 'components/primitives/paragraph/Paragraph.tsx' );
		file( 'components/primitives/button/Button.tsx' );
	} );

	test( 'follows the WordPress entries’ imports into components, core and primitives', () => {
		expect(
			changePaths( makePlugin( 'ucf-events', RELEASE ), {
				base,
				dirOf: ( name ) => path.join( base, 'components/live', name ),
			} )
		).toEqual( [
			'components/live/event-list/EventList.tsx',
			'components/live/event-list/hosts/wp/block.json',
			'components/live/event-list/hosts/wp/index.tsx',
			'components/live/event-list/hosts/wp/render.php',
			'components/live/event-list/lazy.ts',
			'components/live/event-list/style.css',
			'components/primitives/heading/Heading.tsx',
			'components/primitives/heading/index.ts',
			'components/primitives/heading/style.css',
			'components/primitives/paragraph/Paragraph.tsx',
			'core/hosts/read-props.ts',
			'plugins/ucf-events',
			'plugins/shared',
			'tokens',
		] );
	} );
} );

describe( 'changes', () => {
	let gitDir;
	const git = ( ...args ) =>
		execFileSync( 'git', args, {
			cwd: gitDir,
			stdio: 'ignore',
			env: {
				...process.env,
				GIT_AUTHOR_NAME: 'Test',
				GIT_AUTHOR_EMAIL: 'test@example.com',
				GIT_COMMITTER_NAME: 'Test',
				GIT_COMMITTER_EMAIL: 'test@example.com',
			},
		} );
	const commit = ( file, subject ) => {
		mkdirSync( path.dirname( path.join( gitDir, file ) ), {
			recursive: true,
		} );
		writeFileSync( path.join( gitDir, file ), subject );
		git( 'add', '.' );
		git( 'commit', '-q', '-m', subject );
	};
	const list = ( tag ) =>
		changes( {
			tag,
			repo: 'UCF/library',
			paths: [ 'events', 'shared' ],
			gitDir,
		} );

	beforeEach( () => {
		gitDir = path.join( tmp, 'library' );
		mkdirSync( gitDir );
		git( 'init', '-q' );
		commit( 'events/a.css', 'First' );
		git( 'tag', 'v1.0.0' );
	} );

	test( 'says when there is no earlier tag', () => {
		expect( list( 'v1.0.0' ) ).toBe( 'The first release of these blocks.' );
	} );

	test( 'lists only commits since the last tag that touched the paths', () => {
		commit( 'events/a.css', 'Fix the date' );
		commit( 'cards/b.css', 'Restyle the card' );
		commit( 'shared/c.php', 'Share a helper' );
		git( 'tag', 'v1.1.0' );

		const markdown = list( 'v1.1.0' );
		expect( markdown ).toMatch(
			/^Since \[v1\.0\.0\]\(https:\/\/github\.com\/UCF\/library\/compare\/v1\.0\.0\.\.\.v1\.1\.0\):/
		);
		expect( markdown ).toContain( '- Fix the date ([' );
		expect( markdown ).toContain( '- Share a helper ([' );
		expect( markdown ).not.toContain( 'Restyle the card' );
		expect( markdown ).not.toContain( 'First' );
	} );

	test( 'counts a version tag without the v, and skips other tags', () => {
		commit( 'events/a.css', 'Fix the date' );
		git( 'tag', '1.1.0' );
		commit( 'events/a.css', 'Fix the time' );
		git( 'tag', 'staging' );
		commit( 'events/a.css', 'Fix the place' );
		git( 'tag', '1.2.0' );

		const markdown = list( '1.2.0' );
		expect( markdown ).toMatch( /^Since \[1\.1\.0\]/ );
		expect( markdown ).toContain( '- Fix the time ([' );
		expect( markdown ).not.toContain( 'Fix the date' );
	} );

	test( 'points issue numbers at this repo and breaks mentions', () => {
		commit( 'events/a.css', 'Fix #12 for @someone' );
		git( 'tag', 'v1.1.0' );
		expect( list( 'v1.1.0' ) ).toContain(
			'- Fix UCF/library#12 for @\u200bsomeone ('
		);
	} );

	test( 'says when no commit touched the paths', () => {
		commit( 'cards/b.css', 'Restyle the card' );
		git( 'tag', 'v1.1.0' );
		expect( list( 'v1.1.0' ) ).toContain(
			'no commits touched these blocks'
		);
	} );
} );

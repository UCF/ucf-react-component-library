/**
 * CONTEXT: checks scripts/setup.mjs against a throwaway wp-content folder, with local git repos
 * standing in for GitHub: that it clones what is missing, checks what is there, and reports a
 * copy that isn't the repo it should be.
 */
import { execFileSync } from 'node:child_process';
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
import { afterEach, beforeEach, expect, test } from 'vitest';

import { setup } from './setup.mjs';

let tmp;
let wpContent;
let url;

const PLUGINS = [
	{
		name: 'ucf-events',
		release: { repo: 'UCF/UCF-Events-Plugin', folder: 'blocks' },
	},
	{ name: 'ucf-local' },
];
const THEME = 'UCF/ucf-wordpress-block-theme';

const git = ( cwd, ...args ) =>
	execFileSync( 'git', args, {
		cwd,
		stdio: 'ignore',
		env: {
			...process.env,
			GIT_AUTHOR_NAME: 'Test',
			GIT_AUTHOR_EMAIL: 'test@example.com',
			GIT_COMMITTER_NAME: 'Test',
			GIT_COMMITTER_EMAIL: 'test@example.com',
		},
	} );

/**
 * A repo standing in for one on GitHub.
 *
 * @param {string} repo `owner/name`.
 * @param {string} main Its main file's contents.
 */
function makeRemote( repo, main ) {
	const dir = path.join( tmp, 'github', repo );
	mkdirSync( dir, { recursive: true } );
	git( dir, 'init', '-q' );
	writeFileSync( path.join( dir, 'main.php' ), main );
	git( dir, 'add', '.' );
	git( dir, 'commit', '-q', '-m', 'First' );
}

beforeEach( () => {
	tmp = mkdtempSync( path.join( os.tmpdir(), 'ucf-setup-' ) );
	wpContent = path.join( tmp, 'wp-content' );
	mkdirSync( path.join( wpContent, 'plugins' ), { recursive: true } );
	mkdirSync( path.join( wpContent, 'themes' ) );
	url = ( repo ) => path.join( tmp, 'github', repo );
	makeRemote(
		'UCF/UCF-Events-Plugin',
		"<?php require_once __DIR__ . '/blocks/ucf-events.php';"
	);
	makeRemote( THEME, '<?php' );
} );

afterEach( () => {
	rmSync( tmp, { recursive: true, force: true } );
} );

test( 'clones each release repo into plugins/ and the theme into themes/', () => {
	const reports = setup( wpContent, PLUGINS, { theme: THEME, url } );

	expect(
		reports.map( ( { repo, dir, result, errors, warnings } ) => [
			repo,
			path.relative( wpContent, dir ),
			result,
			errors,
			warnings,
		] )
	).toEqual( [
		[
			'UCF/UCF-Events-Plugin',
			'plugins/UCF-Events-Plugin',
			'cloned',
			[],
			[],
		],
		[ THEME, 'themes/ucf-wordpress-block-theme', 'cloned', [], [] ],
	] );
	expect(
		existsSync( path.join( wpContent, 'plugins/UCF-Events-Plugin/.git' ) )
	).toBe( true );
} );

test( 'leaves a checkout that is already there, whatever its case', () => {
	const existing = path.join( wpContent, 'plugins/ucf-events-plugin' );
	git( tmp, 'clone', '-q', url( 'UCF/UCF-Events-Plugin' ), existing );
	writeFileSync( path.join( existing, 'local.txt' ), 'mine' );

	const [ events ] = setup( wpContent, PLUGINS, { theme: THEME, url } );

	expect( events ).toMatchObject( {
		dir: existing,
		result: 'found',
		errors: [],
	} );
	expect( readFileSync( path.join( existing, 'local.txt' ), 'utf8' ) ).toBe(
		'mine'
	);
} );

test( 'reports a folder that isn’t a checkout, or is another repo’s', () => {
	mkdirSync( path.join( wpContent, 'plugins/UCF-Events-Plugin' ) );
	makeRemote( 'UCF/Other-Theme', '<?php' );
	git(
		tmp,
		'clone',
		'-q',
		url( 'UCF/Other-Theme' ),
		path.join( wpContent, 'themes/ucf-wordpress-block-theme' )
	);

	const [ events, theme ] = setup( wpContent, PLUGINS, {
		theme: THEME,
		url,
	} );

	expect( events.errors ).toEqual( [
		expect.stringMatching( /isn’t a git checkout/ ),
	] );
	expect( theme.errors ).toEqual( [
		expect.stringMatching( /is a checkout of .*Other-Theme, not UCF\// ),
	] );
} );

test( 'warns when a release repo doesn’t load the blocks', () => {
	makeRemote( 'UCF/Degree-Plugin', '<?php // no loader' );

	const [ degrees ] = setup(
		wpContent,
		[
			{
				name: 'ucf-degrees',
				release: { repo: 'UCF/Degree-Plugin', folder: 'blocks' },
			},
		],
		{ theme: THEME, url }
	);

	expect( degrees.warnings ).toEqual( [
		expect.stringMatching( /doesn’t require blocks\/ucf-degrees\.php/ ),
	] );
} );

test( 'reports a repo it couldn’t clone', () => {
	const [ events ] = setup( wpContent, PLUGINS, {
		theme: THEME,
		url: ( repo ) => path.join( tmp, 'nowhere', repo ),
	} );

	expect( events.result ).toBe( 'failed' );
	expect( events.errors ).toEqual( [
		expect.stringMatching( /^Couldn’t clone / ),
	] );
} );

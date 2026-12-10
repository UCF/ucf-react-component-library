// @vitest-environment happy-dom
/**
 * The live markup contract: WordPress's PHP and React write the same list from the same feed.
 *
 * A live block's markup exists twice: EventList.tsx (every React host) and
 * hosts/wp/render.php (WordPress, which can't run React on the server), each fed by its own
 * copy of the feed rules (client.ts and client.php). This runs the real PHP under plain `php`,
 * with WordPress's few functions stubbed (core/testing/live.ts), and for each case
 * compares the cleaned-up events with JavaScript's, and render.php's HTML with React's, as a
 * browser reads them.
 *
 * WHY no snapshot here: tests/EventList.test.tsx keeps React's; this only says PHP matches it.
 */
import { createHash } from 'node:crypto';
import {
	copyFileSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, test } from 'vitest';

import {
	hasPhp,
	php,
	phpString,
	sameHtml,
	tempFile,
} from '@/core/testing/live';
import EventList from '../EventList.tsx';
import type { EventListEditableProps } from '../props.ts';
import { normalizeEvents } from '../client.ts';
import { plainText } from '../utils/text.ts';

const here = path.dirname( fileURLToPath( import.meta.url ) );
const wp = path.join( here, '../hosts/wp' );
const fixture = JSON.parse(
	readFileSync( path.join( here, 'fixtures/feed.json' ), 'utf8' )
) as Record< string, unknown >[];

type Props = Pick<
	EventListEditableProps,
	'title' | 'columns' | 'dates' | 'descriptions' | 'emptyMessage'
>;

const DISPLAY: Props = {
	title: '',
	columns: '1',
	dates: 'show',
	descriptions: 'hide',
	emptyMessage: 'There are no upcoming events.',
};

/**
 * What React renders for a feed.
 *
 * @param feed    The feed's JSON.
 * @param options Limit, offset, now, and the display props.
 */
function react(
	feed: unknown,
	options: { limit: number; offset: number; now: Date } & Props
) {
	const { limit, offset, now, ...display } = options;
	return renderToStaticMarkup(
		<EventList
			events={ normalizeEvents( feed, { limit, offset, now } ) }
			{ ...display }
		/>
	);
}

// Edge cases the real feed hasn't shown yet: entities and tags in a title, a missing end, a date
// in another format, noon and midnight, a long description with non-breaking spaces.
const EDGES = [
	{
		id: 'e1',
		title: 'Q&amp;A &#8211; &ldquo;Night&rdquo; <b>Live</b>',
		url: 'https://events.ucf.edu/event/1/?a=1&b=2',
		starts: 'Sat, 07 Nov 2026 12:00:00 -0500',
		ends: null,
		location: 'Student Union &amp; <i>Garden</i>',
		description: `<p>${ 'Word&nbsp;and more '.repeat( 30 ) }</p>`,
	},
	{
		id: 'e2',
		title: 'Midnight run',
		url: 'https://events.ucf.edu/event/2/',
		starts: 'Sun, 08 Nov 2026 00:00:00 -0500',
		ends: 'Sun, 08 Nov 2026 01:00:00 -0500',
		location: '',
		description: '',
	},
	{ id: 'e3', title: 'Wrong date format', starts: '2026-11-08 10:00' },
	{ id: 'e4', title: '', starts: 'Sun, 08 Nov 2026 10:00:00 -0500' },
	'not an event',
];

const MORNING = new Date( '2026-11-06T00:00:00-05:00' );
const AFTERNOON = new Date( '2026-11-06T13:30:00-05:00' );

const cases: Record<
	string,
	{ feed: unknown; limit: number; offset: number; now: Date } & Props
> = {
	'the defaults': {
		feed: fixture,
		limit: 3,
		offset: 0,
		now: MORNING,
		...DISPLAY,
	},
	'every event, with a heading and descriptions': {
		feed: fixture,
		limit: 12,
		offset: 0,
		now: MORNING,
		...DISPLAY,
		title: 'Upcoming “events” & more',
		columns: '2',
		descriptions: 'show',
	},
	'a blank heading, which falls back to the default': {
		feed: fixture,
		limit: 1,
		offset: 0,
		now: MORNING,
		...DISPLAY,
		title: '  ',
	},
	'no date blocks': {
		feed: fixture,
		limit: 3,
		offset: 0,
		now: MORNING,
		...DISPLAY,
		dates: 'hide',
	},
	'an offset': {
		feed: fixture,
		limit: 2,
		offset: 2,
		now: MORNING,
		...DISPLAY,
	},
	'events already over dropped': {
		feed: fixture,
		limit: 12,
		offset: 0,
		now: AFTERNOON,
		...DISPLAY,
	},
	'odd events': {
		feed: EDGES,
		limit: 12,
		offset: 0,
		now: MORNING,
		...DISPLAY,
		descriptions: 'show',
	},
	'no events, with the message': {
		feed: [],
		limit: 3,
		offset: 0,
		now: MORNING,
		...DISPLAY,
	},
	'no events and no message, with a heading': {
		feed: [],
		limit: 3,
		offset: 0,
		now: MORNING,
		...DISPLAY,
		title: 'Events',
		emptyMessage: '',
	},
	'a feed that is not a list': {
		feed: { error: 'Not found' },
		limit: 3,
		offset: 0,
		now: MORNING,
		...DISPLAY,
	},
};

describe.runIf( hasPhp )( 'the Event List in PHP', () => {
	/**
	 * Run render.php as WordPress would, with the fetch stubbed.
	 *
	 * @param attributes The block's attributes.
	 * @param response   What wp_safe_remote_get() returns, as PHP.
	 */
	const run = ( attributes: object, response: string ) =>
		JSON.parse(
			php( `
function ucf_events_event_list_settings() {
	return array( 'feedUrl' => 'https://events.ucf.edu/upcoming/feed.json', 'cacheHours' => 3, 'timeout' => 5 );
}
function wp_safe_remote_get( $url, $args ) {
	$GLOBALS['ucf_test']['requests'][] = array( $url, $args['timeout'] );
	return ${ response };
}
$attributes = json_decode( ${ phpString( JSON.stringify( attributes ) ) }, true );
ob_start();
require ${ phpString( path.join( wp, 'render.php' ) ) };
echo json_encode( array( 'html' => ob_get_clean() ) + $GLOBALS['ucf_test'] );
` )
		) as {
			html: string;
			requests: [ string, number ][];
			cached: [ string, number, number ][];
		};

	/**
	 * A feed as a 200 response, its dates moved to 2099.
	 * WHY 2099: render.php reads the real clock, so the events stay upcoming whenever this runs.
	 * Which events "now" drops is checked with a fixed clock, in the test above the markup's.
	 *
	 * @param feed The feed's JSON.
	 */
	const future = ( feed: unknown ) =>
		JSON.stringify( feed ).replace( / 2026 /g, ' 2099 ' );
	const ok = ( body: string ) =>
		`array( 'body' => file_get_contents( ${ phpString(
			tempFile( body )
		) } ), 'response' => array( 'code' => 200 ) )`;

	test.each( Object.entries( cases ) )(
		'cleans up the feed as JavaScript does: %s',
		( _, { feed, limit, offset, now } ) => {
			const feedFile = tempFile( JSON.stringify( feed ) );
			const events = JSON.parse(
				php( `
require ${ phpString( path.join( wp, 'client.php' ) ) };
$feed = json_decode( file_get_contents( ${ phpString( feedFile ) } ), true );
echo json_encode( ucf_events_event_list_events( $feed, ${ limit }, ${ offset }, ${ Math.floor(
					now.getTime() / 1000
				) } ) );
` )
			);
			expect( events ).toEqual(
				JSON.parse(
					JSON.stringify(
						normalizeEvents( feed, { limit, offset, now } )
					)
				)
			);
		}
	);

	test.each( Object.entries( cases ) )(
		'writes the markup React does: %s',
		( _, { feed, limit, offset, ...display } ) => {
			const body = future( feed );
			const { html } = run(
				{
					limit: String( limit ),
					offset: String( offset ),
					...display,
				},
				ok( body )
			);
			const expected = react( JSON.parse( body ), {
				limit,
				offset,
				...display,
				now: new Date(),
			} );

			// FIX: guards against two empty outputs matching.
			expect( expected ).toContain( 'ucf-c-event-list' );
			expect( sameHtml( html ) ).toBe( sameHtml( expected ) );
		}
	);

	// FIX: mbstring is optional in PHP, and the plugin doesn't require it. Every numeric entity
	// length (1 to 4 bytes of UTF-8), and the invalid ones left as written, without it.
	test( 'decodes numeric entities without mbstring, as JavaScript does', () => {
		const mbstring = JSON.parse(
			php(
				`echo json_encode( extension_loaded( 'mbstring' ) ? get_extension_funcs( 'mbstring' ) : array() );`
			)
		) as string[];
		const text =
			'&#65;&#xE9;&#8211;&#x1F393; &#0;&#xD800;&#x110000;&#99999999999999999999; &#X10FFFF;';
		const decoded = php(
			`
require ${ phpString( path.join( wp, 'client.php' ) ) };
echo ucf_events_event_list_plain_text( ${ phpString( text ) } );
`,
			{ disable: mbstring }
		);

		expect( decoded ).toBe( plainText( text ) );
		expect( decoded ).toContain( 'Aé–🎓' );
	} );

	// The glue: render.php reads the attributes and settings, fetches once and caches.
	describe( 'render.php', () => {
		test( 'writes the list from the site’s default feed, and caches it for the setting’s hours', () => {
			const result = run(
				{ limit: '2', offset: '1', descriptions: 'show' },
				ok( future( fixture ) )
			);

			expect( result.requests ).toEqual( [
				[ 'https://events.ucf.edu/upcoming/feed.json', 5 ],
			] );
			expect( result.cached ).toEqual( [
				[
					`ucf_events_event_list_${ md5(
						'https://events.ucf.edu/upcoming/feed.json'
					) }`,
					fixture.length,
					3 * 3600,
				],
			] );
			expect( sameHtml( result.html ) ).toBe(
				sameHtml(
					react( JSON.parse( future( fixture ) ), {
						limit: 2,
						offset: 1,
						now: new Date(),
						...DISPLAY,
						descriptions: 'show',
					} )
				)
			);
		} );

		test( 'uses the block’s own feed when it has one', () => {
			const result = run(
				{ feedUrl: 'https://events.ucf.edu/calendar/1/feed.json' },
				`array( 'body' => '[]', 'response' => array( 'code' => 200 ) )`
			);
			expect( result.requests[ 0 ]?.[ 0 ] ).toBe(
				'https://events.ucf.edu/calendar/1/feed.json'
			);
		} );

		test( 'shows the message, and caches the failure for 5 minutes only, when the feed fails', () => {
			const result = run(
				{ emptyMessage: 'Nothing on the calendar.' },
				'new WP_Error()'
			);
			expect(
				result.cached.map( ( [ , count, seconds ] ) => [
					count,
					seconds,
				] )
			).toEqual( [ [ 0, 300 ] ] );
			expect( result.html ).toContain( 'Nothing on the calendar.' );
		} );
	} );
} );

describe.runIf( hasPhp )( 'the Event List’s settings in PHP', () => {
	// The plugin's main file, beside a stand-in for its build folder (generated, so absent in a
	// fresh checkout).
	const plugin = mkdtempSync( path.join( os.tmpdir(), 'ucf-events-' ) );
	mkdirSync( path.join( plugin, 'build' ) );
	writeFileSync(
		path.join( plugin, 'build/shared.php' ),
		'<?php function ucf_components_claim( $plugin, $file ) { return true; } function ucf_components_register_plugin( $dir, $url ) {}'
	);
	copyFileSync(
		path.join( here, '../../../../plugins/ucf-events/ucf-events.php' ),
		path.join( plugin, 'ucf-events.php' )
	);
	afterAll( () => rmSync( plugin, { recursive: true, force: true } ) );

	/**
	 * The settings, whether the feed's host is let through, and the editor's settings, with the
	 * site's filter returning `filtered`.
	 * WHY display_errors: a PHP warning then breaks the JSON, so the test fails on one.
	 *
	 * @param filtered What the `ucf_events_event_list_settings` filter returns.
	 * @param oldFeed  The old plugin's `ucf_events_feed_url` option.
	 */
	const settingsWith = ( filtered: unknown, oldFeed: unknown = false ) =>
		JSON.parse(
			php( `
error_reporting( E_ALL );
ini_set( 'display_errors', '1' );
function plugins_url( $path, $file ) { return ''; }
function add_action( ...$args ) {}
function add_filter( ...$args ) {}
function get_option( $name ) { return json_decode( ${ phpString(
				JSON.stringify( oldFeed )
			) }, true ); }
function apply_filters( $name, $value ) {
	$filtered = json_decode( ${ phpString( JSON.stringify( filtered ) ) }, true );
	return 'defaults' === $filtered ? $value : $filtered;
}
function wp_parse_url( $url, $component ) { return parse_url( $url, $component ); }
function wp_json_encode( $value ) { return json_encode( $value ); }
function wp_add_inline_script( $handle, $script, $position ) { $GLOBALS['inline'][] = $script; }
class WP_Block_Type_Registry {
	public static function get_instance() { return new self(); }
	public function get_registered( $name ) { return (object) array( 'editor_script_handles' => array( 'editor' ) ); }
}
require ${ phpString( path.join( plugin, 'ucf-events.php' ) ) };
$GLOBALS['inline'] = array();
ucf_events_event_list_editor_settings();
echo json_encode( array(
	ucf_events_event_list_settings(),
	ucf_events_event_list_allow_host( false, 'events.test' ),
	$GLOBALS['inline'],
) );
` )
		);

	const DEFAULTS = {
		feedUrl: 'https://events.ucf.edu/upcoming/feed.json',
		cacheHours: 3,
		timeout: 5,
	};

	/**
	 * The editor's inline script for a feed. WHY the escaped slashes: json_encode writes them.
	 *
	 * @param feedUrl The feed the editor previews.
	 */
	const editor = ( feedUrl: string ) => [
		`window.ucfEventListSettings = ${ JSON.stringify( { feedUrl } ).replaceAll( '/', '\\/' ) };`,
	];

	test( 'keeps what a filter sets', () => {
		expect(
			settingsWith( {
				feedUrl: 'https://events.test/feed.json',
				cacheHours: 1,
				timeout: 10,
			} )
		).toEqual( [
			{
				feedUrl: 'https://events.test/feed.json',
				cacheHours: 1,
				timeout: 10,
			},
			true,
			editor( 'https://events.test/feed.json' ),
		] );
	} );

	test( 'fills in what a filter leaves out', () => {
		expect( settingsWith( { timeout: 10 } ) ).toEqual( [
			{ ...DEFAULTS, timeout: 10 },
			false,
			editor( DEFAULTS.feedUrl ),
		] );
	} );

	test.each( [ 'not settings', null, 7 ] )(
		'uses the defaults when a filter returns something other than an array: %s',
		( filtered ) => {
			expect( settingsWith( filtered ) ).toEqual( [
				DEFAULTS,
				false,
				editor( DEFAULTS.feedUrl ),
			] );
		}
	);

	test( 'defaults to the old plugin’s feed, under what a filter sets', () => {
		const old = 'https://events.test/old.json';
		expect( settingsWith( 'defaults', old )[ 0 ] ).toEqual( {
			...DEFAULTS,
			feedUrl: old,
		} );
		expect( settingsWith( { timeout: 10 }, old ) ).toEqual( [
			{ ...DEFAULTS, feedUrl: old, timeout: 10 },
			true,
			editor( old ),
		] );
		expect(
			settingsWith(
				{ feedUrl: 'https://other.test/feed.json' },
				old
			)[ 0 ].feedUrl
		).toBe( 'https://other.test/feed.json' );
	} );
} );

/**
 * An md5 hash, as PHP's md5() writes it: the cache key.
 *
 * @param text Text.
 */
function md5( text: string ): string {
	return createHash( 'md5' ).update( text ).digest( 'hex' );
}

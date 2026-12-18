/**
 * CONTEXT: the markup contract: WordPress and React render the same HTML, matching the
 * snapshot. Why: components/content-units/highlight/tests/Highlight.test.tsx.
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderToString } from '@wordpress/element';

import type { Tile } from '@/core/hosts/prop-definitions';
import QuickLinks, { type QuickLinksProps } from '../QuickLinks.tsx';

// What `useBlockProps.save()` adds for this block.
// SYNC: the block name in wp/block.json.
const WP_WRAPPER = { className: 'wp-block-ucf-content-quick-links' };

const tile = ( label: string, href = '/admissions/' ): Tile => ( {
	label,
	description: `About ${ label }.`,
	href,
} );

const cases: Record< string, QuickLinksProps > = {
	defaults: {},
	tiles: {
		tiles: [
			tile( 'Can I get in?' ),
			{ label: 'What will it cost?', description: '', href: '/cost/' },
		],
	},
};

// Each tile's title, linked or not.
const titlesIn = ( html: string ) =>
	[ ...html.matchAll( /__link"[^>]*>([^<]*)</g ) ].map(
		( [ , text ] ) => text
	);

describe( 'QuickLinks', () => {
	for ( const [ name, props ] of Object.entries( cases ) ) {
		it( `renders the same in WordPress and React: ${ name }`, () => {
			const element = <QuickLinks { ...WP_WRAPPER } { ...props } />;
			const html = renderToStaticMarkup( element );

			expect( renderToString( element ) ).toBe( html );
			expect( html ).toMatchSnapshot();
		} );
	}

	// SPEC: the design allows four at most.
	it( 'shows the first four tiles only', () => {
		const html = renderToStaticMarkup(
			<QuickLinks
				tiles={ [ 'A', 'B', 'C', 'D', 'E' ].map( ( l ) => tile( l ) ) }
			/>
		);
		expect( titlesIn( html ) ).toEqual( [ 'A', 'B', 'C', 'D' ] );
	} );

	// WHY: a half-filled tile in the sidebar shouldn't publish an empty link.
	// SPEC: a new block starts with three tiles to fill in.
	it( 'starts with three tiles', () => {
		expect( titlesIn( renderToStaticMarkup( <QuickLinks /> ) ) ).toEqual( [
			'Can I get in?',
			'What will it cost?',
			'What do graduates do?',
		] );
	} );

	it( 'leaves out a tile with no text, and a description that is empty', () => {
		const html = renderToStaticMarkup(
			<QuickLinks
				tiles={ [
					tile( '' ),
					tile( ' \n ' ),
					{ label: 'Costs', description: '  ', href: '/cost/' },
				] }
			/>
		);
		expect( titlesIn( html ) ).toEqual( [ 'Costs' ] );
		expect( html ).not.toContain( 'ucf-c-quick-links__description' );
	} );

	// WHY: only schemes WordPress also allows, so save() matches what WordPress keeps.
	it.each( [
		'javascript:alert(1)',
		' DATA:text/html,x',
		'ftp://files.ucf.edu/',
		'blob:https://www.ucf.edu/x',
		// FIX: browsers drop tabs and newlines inside a URL, and control characters at its ends.
		'java\nscript:alert(1)',
		'java\tscript:alert(1)',
		'\u0001javascript:alert(1)',
	] )( 'drops an address outside the allowed schemes: %j', ( href ) => {
		const html = renderToStaticMarkup(
			<QuickLinks
				tiles={ [
					tile( 'Bad', href ),
					tile( 'Good', 'https://www.ucf.edu/' ),
				] }
			/>
		);
		expect( html.match( /href="[^"]*"/g ) ).toEqual( [
			'href="https://www.ucf.edu/"',
		] );
	} );

	it.each( [
		'/admissions/',
		'admissions/',
		'#apply',
		'?term=fall',
		'//www.ucf.edu/',
		'http://www.ucf.edu/',
		'HTTPS://www.ucf.edu/',
		'mailto:admissions@ucf.edu',
		'tel:+14078232000',
	] )( 'keeps a relative address or an allowed scheme: %j', ( href ) => {
		const html = renderToStaticMarkup(
			<QuickLinks tiles={ [ tile( 'Good', href ) ] } />
		);
		expect( html ).toContain( `href="${ href }"` );
	} );

	// A11Y: a link with nowhere to go looks clickable but isn't, so it shows as text.
	it.each( [ '', '  ', 'ftp://files.ucf.edu/' ] )(
		'renders a tile with no usable address as text: %j',
		( href ) => {
			const html = renderToStaticMarkup(
				<QuickLinks tiles={ [ tile( 'Bad', href ), tile( 'Good' ) ] } />
			);
			expect( html ).toContain(
				'<li class="ucf-c-quick-links__item ucf-c-quick-links__item--unlinked"><span class="ucf-c-quick-links__link">Bad</span>'
			);
			expect( html.match( /<a\b[^>]*>/g ) ).toEqual( [
				'<a class="ucf-c-quick-links__link" href="/admissions/">',
			] );
		}
	);

	// FIX: Safari drops a list's semantics when `list-style: none`, so the role puts them back.
	it( 'marks its list as a list', () => {
		expect( renderToStaticMarkup( <QuickLinks /> ) ).toMatch(
			/<ul class="ucf-c-quick-links__list" role="list">/
		);
	} );

	// WHY: it takes no content, so stray children must not render.
	it( 'renders no children', () => {
		expect(
			renderToStaticMarkup(
				<QuickLinks>
					<p>Stray</p>
				</QuickLinks>
			)
		).not.toContain( 'Stray' );
	} );
} );

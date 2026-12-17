// @vitest-environment happy-dom
/**
 * The Call to Action's markup contract, and what it starts with in each host.
 *
 * The snapshot is the markup WordPress stores in every post with a Call to Action block, so a
 * change here needs a major version and a deprecation.
 */
import { renderToString } from '@wordpress/element';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { resolveParts } from '@/core/frame/read-parts';
import { presetContent } from '@/core/frame/render-parts';
import type { PuckSlot } from '@/core/hosts/puck/types';
import { blockSettings } from '@/core/hosts/wordpress/block';
import {
	toBlocks,
	type BlockTemplate,
} from '@/core/hosts/wordpress/parts-to-blocks';
import CallToAction, { type CallToActionProps } from '../CallToAction.tsx';
import { PARTS } from '../frame/parts.ts';
import { DEFAULT_PRESET } from '../frame/presets.ts';
import { TEMPLATE } from '../hosts/puck/config.tsx';

// What `useBlockProps.save()` adds for this block.
// SYNC: the block name in wp/block.json.
const WP_WRAPPER = { className: 'wp-block-ucf-content-call-to-action' };

const cases: Record< string, CallToActionProps > = {
	defaults: {},
	'dark, constrained, cozy': {
		composition: 'dark',
		width: 'constrained',
		spacing: 'cozy',
	},
	// Puck's HTML anchor field.
	'with an anchor': { anchor: 'apply' },
};

/**
 * Every attribute an editor could publish without seeing it: text or an address.
 *
 * @param blocks A block template.
 */
const written = ( blocks: BlockTemplate = [] ): string[] =>
	blocks.flatMap( ( [ name, attributes = {}, inner ] ) => [
		...Object.keys( attributes )
			.filter( ( key ) => [ 'content', 'text', 'url' ].includes( key ) )
			.map( ( key ) => `${ name } ${ key }` ),
		...written( inner ),
	] );

describe( 'CallToAction', () => {
	for ( const [ name, props ] of Object.entries( cases ) ) {
		it( `renders the same in WordPress and React: ${ name }`, () => {
			const element = (
				<CallToAction { ...WP_WRAPPER } { ...props }>
					<p>Content</p>
				</CallToAction>
			);
			const html = renderToStaticMarkup( element );

			expect( renderToString( element ) ).toBe( html );
			expect( html ).toMatchSnapshot();
		} );
	}

	// SPEC: the one gold band on a page.
	it( 'is a gold Section band, marked as a Call to Action', () => {
		const html = renderToStaticMarkup( <CallToAction /> );
		expect( html ).toMatch(
			/^<section class="ucf-c-call-to-action ucf-section ucf-composition-gold"/
		);
	} );

	// WHY: WordPress and Puck each edit the content through their own element. If the markup
	// rendered its children anywhere else, blocks dropped in would land outside it.
	it( 'renders its content area as the element a host passes for it', () => {
		const Zone = ( props: object ) => <div data-zone="" { ...props } />;
		expect(
			renderToStaticMarkup(
				<CallToAction.port.Frame areas={ { content: Zone } } />
			)
		).toContain(
			'<div data-zone="" class="ucf-c-call-to-action__content">'
		);
	} );
} );

describe( 'what a new Call to Action starts with', () => {
	it( 'on a React site: its text beside its buttons, the second an outline', () => {
		const html = renderToStaticMarkup(
			<CallToAction>
				{ presetContent( PARTS, DEFAULT_PRESET ) }
			</CallToAction>
		);
		expect( html ).toContain( 'data-distribution="1:auto"' );
		expect( html ).toContain( '>Ready when you are</h2>' );
		expect( html.match( /data-variant="\w+"/g ) ).toEqual( [
			'data-variant="fill"',
			'data-variant="outline"',
		] );
	} );

	it( 'in WordPress: its text in a two-thirds column beside its buttons', () => {
		expect(
			toBlocks( resolveParts( PARTS, DEFAULT_PRESET.parts ) )
		).toEqual( [
			[
				'core/columns',
				{ verticalAlignment: 'center' },
				[
					[
						'core/column',
						{ width: '66.66%' },
						[
							[
								'core/heading',
								{ level: 2, placeholder: 'Ready when you are' },
							],
							[
								'core/paragraph',
								{
									placeholder:
										'One sentence that says what happens next.',
								},
							],
						],
					],
					[
						'core/column',
						{},
						[
							[
								'core/buttons',
								{},
								[
									[
										'core/button',
										{
											placeholder:
												'Start your application',
										},
									],
									[
										'core/button',
										{
											placeholder: 'Request information',
											className: 'is-style-outline',
										},
									],
								],
							],
						],
					],
				],
			],
		] );
	} );

	// WHY: whatever a new block starts with is published if an editor misses it.
	it( 'in WordPress: placeholders only, no text or address', () => {
		expect(
			written( toBlocks( resolveParts( PARTS, DEFAULT_PRESET.parts ) ) )
		).toEqual( [] );
	} );

	it( 'in WordPress’s inserter: a preview with its text, on gold', () => {
		const example = blockSettings( CallToAction ).example as {
			attributes: object;
		};
		expect( JSON.stringify( example ) ).toContain(
			'"content":"Ready when you are"'
		);
		expect( example.attributes ).toEqual( {} );
	} );

	it( 'in Puck: the Columns primitive around its text and buttons', () => {
		const [ columns ] = TEMPLATE;
		expect( columns ).toMatchObject( {
			type: 'Columns',
			props: { distribution: '1:auto', gap: 'regular' },
		} );
		const [ text, actions ] = columns!.props.blocks as PuckSlot;
		expect(
			( text!.props.blocks as PuckSlot ).map( ( b ) => b.type )
		).toEqual( [ 'Heading', 'Paragraph' ] );
		expect(
			( actions!.props.blocks as PuckSlot ).map( ( b ) => b.type )
		).toEqual( [ 'Button', 'Button' ] );
	} );

	// WHY: Puck has no placeholders, so sample copy in a template is published if an editor misses it.
	it( 'in Puck: labels, not its sample copy, and no address', () => {
		const text = JSON.stringify( TEMPLATE );
		expect( text ).not.toContain( 'Ready when you are' );
		expect( text ).not.toContain( '"url":"#"' );
		expect( text ).toContain( '"content":"Heading"' );
		expect( text ).toContain( '"text":"Primary button"' );
	} );
} );

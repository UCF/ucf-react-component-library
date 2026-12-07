// @vitest-environment happy-dom
/** CONTEXT: the Call to Action reaches WordPress as a variation of the Section, in core blocks. */
import { getBlockVariations } from '@wordpress/blocks';
import { describe, expect, it } from 'vitest';

import '@/components/page-structure/section/hosts/wp/index';
import type { BlockTemplate } from '@/core/hosts/wordpress/parts-to-blocks';
import { LAYOUT } from '../layout.ts';

const variation = () =>
	getBlockVariations( 'ucf-content/section', 'inserter' )?.find(
		( item ) => item.name === LAYOUT.name
	);
const template = () =>
	( variation()?.innerBlocks ?? [] ) as unknown as BlockTemplate;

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

describe( 'Call to Action in WordPress', () => {
	it( 'is a variation of the Section, starting gold', () => {
		expect( variation() ).toMatchObject( {
			title: LAYOUT.title,
			attributes: { composition: 'gold' },
		} );
	} );

	// SPEC: text beside buttons, as in React and Puck (layout.test.tsx), in core blocks.
	it( 'starts with its text in a two-thirds column beside its buttons', () => {
		expect( template() ).toEqual( [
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
								{ placeholder: 'Ready when you are' },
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
	it( 'inserts placeholders only: no text or address', () => {
		expect( written( template() ) ).toEqual( [] );
	} );

	it( 'previews with its text', () => {
		const example = JSON.stringify( variation()?.example );
		expect( example ).toContain( '"content":"Ready when you are"' );
		expect( example ).toContain( '"text":"Start your application"' );
	} );
} );

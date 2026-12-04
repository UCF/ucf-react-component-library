/** CONTEXT: a layout's Columns and Column as core blocks: how a Row and a stack of blocks map. */
import { describe, expect, it } from 'vitest';

import { toBlockTemplate } from '../to-blocks.ts';
import type { LayoutNode } from '../types.ts';

const buttons: LayoutNode[] = [
	{ block: 'Button', props: { text: 'One' } },
	{ block: 'Button', props: { text: 'Two' } },
];

/**
 * A Columns of one Column, as core blocks: what the Column holds.
 *
 * @param column The Column.
 */
const inside = ( column: LayoutNode ) =>
	toBlockTemplate( [
		{ block: 'Columns', children: [ column ] },
	] )[ 0 ]![ 2 ]![ 0 ]![ 2 ];

describe( 'toBlockTemplate()', () => {
	it( 'stacks buttons in a stacked Column, each in a core Buttons of its own', () => {
		expect(
			inside( { block: 'Column', children: buttons } )?.map(
				( [ name ] ) => name
			)
		).toEqual( [ 'core/buttons', 'core/buttons' ] );
	} );

	it( 'puts buttons in one core Buttons in a Row Column', () => {
		const blocks = inside( {
			block: 'Column',
			props: { direction: 'row' },
			children: buttons,
		} );
		expect( blocks ).toHaveLength( 1 );
		expect( blocks![ 0 ]![ 0 ] ).toBe( 'core/buttons' );
		expect( blocks![ 0 ]![ 2 ] ).toHaveLength( 2 );
	} );

	it( 'puts anything else in a core Group set to Row in a Row Column', () => {
		const [ group ] = inside( {
			block: 'Column',
			props: { direction: 'row' },
			children: [ { block: 'Paragraph', props: {} }, ...buttons ],
		} )!;
		expect( group![ 0 ] ).toBe( 'core/group' );
		expect( group![ 1 ] ).toMatchObject( {
			layout: { type: 'flex', flexWrap: 'wrap' },
		} );
		expect( group![ 2 ] ).toHaveLength( 3 );
	} );

	it( 'justifies and spaces a Row’s core Buttons as the Column says', () => {
		const [ group ] = inside( {
			block: 'Column',
			props: { direction: 'row', justify: 'space-between', gap: 'tight' },
			children: buttons,
		} )!;
		expect( group![ 1 ] ).toEqual( {
			layout: { type: 'flex', justifyContent: 'space-between' },
			style: { spacing: { blockGap: 'var:preset|spacing|20' } },
		} );
	} );

	it( 'puts a centered Stack in a core Group set to Stack', () => {
		const [ group ] = inside( {
			block: 'Column',
			props: { justify: 'center' },
			children: buttons,
		} )!;
		expect( group![ 0 ] ).toBe( 'core/group' );
		expect( group![ 1 ] ).toEqual( {
			layout: {
				type: 'flex',
				orientation: 'vertical',
				justifyContent: 'center',
			},
		} );
	} );

	it( 'gives a Stack’s gap to its core Column, and reads Space between as Left', () => {
		const [ column ] = toBlockTemplate( [
			{
				block: 'Columns',
				children: [
					{
						block: 'Column',
						props: { justify: 'space-between', gap: 'wide' },
						children: buttons,
					},
				],
			},
		] )[ 0 ]![ 2 ]!;
		expect( column![ 1 ] ).toEqual( {
			style: { spacing: { blockGap: 'var:preset|spacing|60' } },
		} );
		expect( column![ 2 ]!.map( ( [ name ] ) => name ) ).toEqual( [
			'core/buttons',
			'core/buttons',
		] );
	} );

	// FIX: grouping a Row's buttons changed the blocks it fell back to, so a paragraph and two
	// buttons came out as One, One and Two, then Two.
	it( 'keeps each button once in a Row that isn’t only buttons', () => {
		const [ group ] = inside( {
			block: 'Column',
			props: { direction: 'row' },
			children: [ { block: 'Paragraph', props: {} }, ...buttons ],
		} )!;
		expect(
			group![ 2 ]!.map( ( [ name, , inner = [] ] ) => [
				name,
				inner.map( ( [ , attributes ] ) => attributes?.placeholder ),
			] )
		).toEqual( [
			[ 'core/paragraph', [] ],
			[ 'core/buttons', [ 'One' ] ],
			[ 'core/buttons', [ 'Two' ] ],
		] );
	} );

	// WHY: core Columns can't swap sides, and inserting them unswapped is a different design.
	it( 'refuses reversed Columns', () => {
		expect( () =>
			toBlockTemplate( [
				{ block: 'Columns', props: { order: 'reverse' }, children: [] },
			] )
		).toThrow( /Reversed Columns/ );
	} );
} );

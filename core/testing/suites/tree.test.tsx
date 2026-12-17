// @vitest-environment happy-dom
/**
 * Step 7 · content · a preset's tree of parts in Columns reaches every host, through each host's
 * one parts-to-* file. How Columns map to core blocks is checked here too.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { frame } from '../../frame/frame.tsx';
import { partsIn, resolveParts } from '../../frame/read-parts.ts';
import type { NodeOf, PartOf } from '../../frame/types.ts';
import { presetFields, presetFieldsFor } from '../../hosts/puck/presets.ts';
import { toPrimitives } from '../../hosts/puck/parts-to-primitives.ts';
import { blockSettings } from '../../hosts/wordpress/block.tsx';
import {
	toBlocks,
	type BlockTemplate,
} from '../../hosts/wordpress/parts-to-blocks.ts';

// ── A frame whose preset nests ─────────────────────────────────────────────────────────────────

// WHY an eyebrow no preset holds: content must refuse it, though the component has one.
const PARTS = {
	eyebrow: { kind: 'text' },
	title: { kind: 'heading', className: 'test-c-split__title' },
	action: { kind: 'button' },
} as const;

const SPLIT = {
	name: 'split',
	title: 'Split: Title beside action',
	description: 'A title beside its button.',
	wpIcon: 'columns',
	props: {},
	parts: [
		{
			block: 'Columns',
			props: { distribution: '2:1' },
			children: [
				{
					block: 'Column',
					children: [ { part: 'title', text: 'Title', level: 2 } ],
				},
				{
					block: 'Column',
					children: [ { part: 'action', text: 'Go', url: '/go' } ],
				},
			],
		},
	],
} as const;

const Split = frame(
	( { area, children } ) => (
		<div className="test-c-split">{ area( 'content', {}, children ) }</div>
	),
	{
		slug: 'split',
		title: 'Split',
		kind: 'content',
		props: {},
		parts: PARTS,
		presets: [ SPLIT ],
		defaultPreset: SPLIT,
		wpIcon: 'columns',
	}
);

describe( 'a preset with Columns', () => {
	it( 'renders its parts inside its Columns on a React site, from content by part name', () => {
		const html = renderToStaticMarkup(
			<Split
				preset="split"
				content={ {
					title: 'Hello',
					action: { text: 'Go', url: '/go' },
				} }
			/>
		);
		expect( html ).toMatch(
			/ucf-c-columns.*ucf-c-column.*test-c-split__title[^>]*>Hello<.*ucf-c-column.*>Go</
		);
	} );

	it( 'takes content only for the parts it holds, at any depth', () => {
		const html = renderToStaticMarkup(
			// @ts-expect-error: the split preset holds no `eyebrow`.
			<Split preset="split" content={ { eyebrow: 'Not shown' } } />
		);
		expect( html ).not.toContain( 'Not shown' );
	} );

	it( 'starts WordPress with core Columns around its parts, each with its class', () => {
		const [ variation ] = blockSettings( Split ).variations ?? [];
		expect( variation?.innerBlocks ).toEqual( [
			[
				'core/columns',
				{},
				[
					[
						'core/column',
						{ width: '66.66%' },
						[
							[
								'core/heading',
								{
									level: 2,
									placeholder: 'Title',
									className: 'test-c-split__title',
								},
							],
						],
					],
					[
						'core/column',
						{ width: '33.33%' },
						[
							[
								'core/buttons',
								{},
								[ [ 'core/button', { placeholder: 'Go' } ] ],
							],
						],
					],
				],
			],
		] );
	} );

	it( 'starts Puck with the Columns primitive around its parts, nested in `blocks`', () => {
		const [ columns ] = toPrimitives( resolveParts( PARTS, SPLIT.parts ) );
		expect( columns?.type ).toBe( 'Columns' );
		expect( columns?.props ).toMatchObject( { distribution: '2:1' } );
		const inner = columns?.props.blocks as ReturnType<
			typeof toPrimitives
		>;
		expect( inner.map( ( column ) => column.type ) ).toEqual( [
			'Column',
			'Column',
		] );
		expect(
			(
				inner[ 0 ]?.props.blocks as ReturnType< typeof toPrimitives >
			 )[ 0 ]
		).toMatchObject( {
			type: 'Heading',
			props: { content: 'Title', className: 'test-c-split__title' },
		} );
	} );

	it( 'gives Puck a field for each part it holds, at any depth', () => {
		const fields = presetFieldsFor(
			[ SPLIT ],
			presetFields( PARTS, [ SPLIT ] )
		)( { props: { preset: 'split' } } );
		expect( Object.keys( fields.content.objectFields ) ).toEqual( [
			'title',
			'action',
		] );
	} );

	it( 'lists its parts in order with partsIn()', () => {
		expect(
			partsIn< { part: string } >( SPLIT.parts ).map(
				( { part } ) => part
			)
		).toEqual( [ 'title', 'action' ] );
	} );
} );

// ── Columns in WordPress ───────────────────────────────────────────────────────────────────────

const COLUMN_PARTS = {
	one: { kind: 'button' },
	two: { kind: 'button' },
	body: { kind: 'text' },
} as const;
type ColumnPart = PartOf< typeof COLUMN_PARTS >;

const buttons: ColumnPart[] = [
	{ part: 'one', text: 'One', url: '' },
	{ part: 'two', text: 'Two', url: '' },
];
const paragraph: ColumnPart = { part: 'body', text: 'Body' };

/**
 * A Columns of one Column, as core blocks.
 *
 * @param column The Column.
 */
const columnOf = (
	column: Extract<
		NodeOf< ColumnPart >,
		{ block: string }
	>[ 'children' ][ number ]
) =>
	toBlocks(
		resolveParts( COLUMN_PARTS, [
			{ block: 'Columns', children: [ column ] },
		] )
	)[ 0 ]![ 2 ]![ 0 ]!;

/**
 * What a Column holds, as core blocks.
 *
 * @param column The Column.
 */
const inside = ( column: Parameters< typeof columnOf >[ 0 ] ): BlockTemplate =>
	columnOf( column )[ 2 ]!;

describe( 'Columns in WordPress', () => {
	it( 'stacks buttons in a stacked Column, each in a core Buttons of its own', () => {
		expect(
			inside( { block: 'Column', children: buttons } ).map(
				( [ name ] ) => name
			)
		).toEqual( [ 'core/buttons', 'core/buttons' ] );
	} );

	it( 'puts buttons side by side outside Columns in one core Buttons', () => {
		const blocks = toBlocks( resolveParts( COLUMN_PARTS, buttons ) );
		expect( blocks ).toHaveLength( 1 );
		expect( blocks[ 0 ]![ 2 ] ).toHaveLength( 2 );
	} );

	it( 'puts buttons in one core Buttons in a Row Column', () => {
		const blocks = inside( {
			block: 'Column',
			props: { direction: 'row' },
			children: buttons,
		} );
		expect( blocks ).toHaveLength( 1 );
		expect( blocks[ 0 ]![ 0 ] ).toBe( 'core/buttons' );
		expect( blocks[ 0 ]![ 2 ] ).toHaveLength( 2 );
	} );

	it( 'puts anything else in a core Group set to Row in a Row Column', () => {
		const [ group ] = inside( {
			block: 'Column',
			props: { direction: 'row' },
			children: [ paragraph, ...buttons ],
		} );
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
		} );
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
		} );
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
		const column = columnOf( {
			block: 'Column',
			props: { justify: 'space-between', gap: 'wide' },
			children: buttons,
		} );
		expect( column[ 1 ] ).toEqual( {
			style: { spacing: { blockGap: 'var:preset|spacing|60' } },
		} );
		expect( column[ 2 ]!.map( ( [ name ] ) => name ) ).toEqual( [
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
			children: [ paragraph, ...buttons ],
		} );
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
			toBlocks(
				resolveParts( COLUMN_PARTS, [
					{
						block: 'Columns',
						props: { order: 'reverse' },
						children: [],
					},
				] )
			)
		).toThrow( /Reversed Columns/ );
	} );
} );

/**
 * Step 6 · WordPress · content · parts → core blocks.
 *
 * For variations, the block template and the inserter preview.
 * SYNC: puck/parts.ts builds the same parts as primitives.
 * WHY placeholders, not text: a variation inserts real blocks, and text that looks written would
 * get published by an editor who missed it. That goes for links and buttons too: no text, and no
 * `#` address to publish as a link to nowhere. The preview (`sample`) is never saved, so it has
 * text.
 */

import type { ColumnEditableProps } from '@/components/primitives/column/props';
import type { ColumnsEditableProps } from '@/components/primitives/columns/props';
import { SAMPLE as IMAGE_SAMPLE } from '@/components/primitives/image/props';
import { unhandledPart } from '../../frame/read-parts.ts';
import type { AnyNodeOf, ResolvedPart } from '../../frame/types.ts';

// ── Parts → blocks ─────────────────────────────────────────────────────────────────────────────

// WordPress's block template: a block's name, its attributes, and the blocks inside it.
export type BlockTemplate = [
	string,
	Record< string, unknown >?,
	BlockTemplate?,
][];

/**
 * A tree as core blocks: each part, and core Columns around them. Buttons side by side share one
 * core Buttons.
 *
 * @param nodes          A tree, from resolveParts().
 * @param options        How to fill it.
 * @param options.sample Real text and a sample image instead of placeholders, for a preview that is
 *                       never saved.
 */
export function toBlocks(
	nodes: readonly AnyNodeOf< ResolvedPart >[],
	options: { sample?: boolean } = {}
): BlockTemplate {
	return groupButtons( blocksOf( nodes, options ) );
}

/**
 * A tree as core blocks, each button in a core Buttons of its own.
 *
 * @param nodes          A tree.
 * @param options        How to fill it.
 * @param options.sample Real text instead of placeholders.
 * @param options.width  This Column's width, from the Columns it is in.
 */
function blocksOf(
	nodes: readonly AnyNodeOf< ResolvedPart >[],
	{ sample = false, width }: { sample?: boolean; width?: string } = {}
): BlockTemplate {
	// Placeholder text, or the text itself in a sample.
	const text = ( value: string ) =>
		sample ? { content: value } : { placeholder: value };
	// The part's class, when its look has one.
	const classOf = ( className: string ) => ( className ? { className } : {} );

	return nodes.map( ( part ): BlockTemplate[ number ] => {
		if ( 'block' in part ) {
			return part.block === 'Columns'
				? toColumns( part, sample )
				: toColumn(
						blocksOf( part.children, { sample } ),
						part,
						width
					);
		}
		switch ( part.kind ) {
			case 'image':
				return [
					'core/image',
					{
						// A fixed shape crops to fill it; with none, the image keeps its own.
						...( part.aspectRatio && {
							aspectRatio: part.aspectRatio,
							scale: 'cover',
						} ),
						...classOf( part.className ),
						...( part.alt !== undefined && { alt: part.alt } ),
						...( part.url !== undefined && { url: part.url } ),
						...( sample && {
							url: part.url ?? IMAGE_SAMPLE.url,
							alt: part.alt ?? '',
						} ),
					},
				];
			case 'heading':
				return [
					'core/heading',
					{
						level: part.level,
						...text( part.text ),
						...classOf( part.className ),
					},
				];
			case 'text':
				return [
					'core/paragraph',
					{ ...text( part.text ), ...classOf( part.className ) },
				];
			case 'link':
				return [
					'core/paragraph',
					{
						...classOf( part.className ),
						...( sample
							? {
									content: `<a href="${ part.url }">${ part.text }</a>`,
								}
							: { placeholder: part.text } ),
					},
				];
			case 'button':
				return [
					'core/buttons',
					{},
					[
						[
							'core/button',
							{
								...( sample
									? { text: part.text, url: part.url }
									: { placeholder: part.text } ),
								...classOf(
									[
										part.className,
										part.outline && 'is-style-outline',
									]
										.filter( Boolean )
										.join( ' ' )
								),
							},
						],
					],
				];
			default:
				return unhandledPart( part );
		}
	} );
}

// ── Columns → core Columns ─────────────────────────────────────────────────────────────────────

/**
 * Each column's width in core Columns, for a distribution; none shares the rest equally.
 * WHY 1:auto as two-thirds: core has no size-to-content column; its text column gets the 8 of 12.
 */
const WIDTHS: Record<
	ColumnsEditableProps[ 'distribution' ],
	readonly ( string | undefined )[]
> = {
	'1:1': [],
	'2:1': [ '66.66%', '33.33%' ],
	'1:2': [ '33.33%', '66.66%' ],
	'1:1:1': [],
	'1:1:1:1': [],
	'1:auto': [ '66.66%' ],
};

/** The gaps as the theme's spacing presets. SYNC: columns/style.css. */
const GAPS: Record< ColumnsEditableProps[ 'gap' ], string > = {
	tight: 'var:preset|spacing|40',
	regular: 'var:preset|spacing|60',
	wide: 'var:preset|spacing|80',
};

/** The Column's gaps as the theme's spacing presets. SYNC: column/style.css. */
const COLUMN_GAPS: Record< ColumnEditableProps[ 'gap' ], string > = {
	tight: 'var:preset|spacing|20',
	regular: 'var:preset|spacing|40',
	wide: 'var:preset|spacing|60',
};

/**
 * A Columns as core Columns, each Column with its width. Only the props it sets are written; the
 * rest are core's own defaults.
 *
 * @param node   A Columns.
 * @param sample Real text instead of placeholders.
 */
function toColumns(
	node: Extract< AnyNodeOf< ResolvedPart >, { block: 'Columns' } >,
	sample: boolean
): BlockTemplate[ number ] {
	const { distribution = '1:1', gap, valign, order } = node.props ?? {};
	// FIX: core Columns can't swap sides; dropping it would insert a different design.
	if ( order === 'reverse' ) {
		throw new Error(
			'Reversed Columns have no WordPress block yet (docs/todo.md).'
		);
	}
	const widths = WIDTHS[ distribution ];
	return [
		'core/columns',
		{
			// WHY no stretch: core Columns stretch unless aligned.
			...( valign &&
				valign !== 'stretch' && { verticalAlignment: valign } ),
			...( gap && { style: { spacing: { blockGap: GAPS[ gap ] } } } ),
		},
		node.children.map(
			( column, index ) =>
				blocksOf( [ column ], { sample, width: widths[ index ] } )[ 0 ]!
		),
	];
}

/**
 * A Column as core Column, its blocks laid out as its props say. A Row's buttons share one core
 * Buttons; anything else in a Row, or a justified Stack, goes in a core Group set to Row or Stack,
 * which justifies as the Column does. Stacked, each button keeps a core Buttons of its own.
 *
 * @param blocks     The Column's blocks.
 * @param node       The Column.
 * @param node.props Its props: direction, justify, gap.
 * @param width      Its width, from the Columns it is in.
 */
function toColumn(
	blocks: BlockTemplate,
	{
		props: { direction, justify, gap } = {},
	}: { props?: Partial< ColumnEditableProps > },
	width?: string
): BlockTemplate[ number ] {
	const column = (
		attributes: Record< string, unknown >,
		inner: BlockTemplate
	): BlockTemplate[ number ] => [
		'core/column',
		{ ...( width && { width } ), ...attributes },
		inner,
	];
	const spacing = gap
		? { style: { spacing: { blockGap: COLUMN_GAPS[ gap ] } } }
		: {};
	const justified = justify && { justifyContent: justify };

	if ( direction !== 'row' ) {
		// SPEC: a Stack treats Space between as Left (column/props.ts).
		if ( ! justify || justify === 'left' || justify === 'space-between' ) {
			return column( spacing, blocks );
		}
		const layout = { type: 'flex', orientation: 'vertical', ...justified };
		return column( {}, [
			[ 'core/group', { layout, ...spacing }, blocks ],
		] );
	}

	if (
		blocks.length > 0 &&
		blocks.every( ( [ name ] ) => name === 'core/buttons' )
	) {
		const [ name, attributes, inner ] = groupButtons( blocks )[ 0 ]!;
		return column( {}, [
			[
				name,
				{
					...attributes,
					...( justified && {
						layout: { type: 'flex', ...justified },
					} ),
					...spacing,
				},
				inner,
			],
		] );
	}
	const layout = {
		type: 'flex',
		flexWrap: 'wrap',
		verticalAlignment: 'center',
		...justified,
	};
	return column( {}, [ [ 'core/group', { layout, ...spacing }, blocks ] ] );
}

/**
 * Core Buttons groups side by side merged into one.
 * WHY: buttons side by side share one core Buttons group, so they sit in a row.
 *
 * @param blocks Blocks, each button in its own core Buttons.
 */
export function groupButtons( blocks: BlockTemplate ): BlockTemplate {
	return blocks.reduce< BlockTemplate >( ( merged, block ) => {
		const last = merged.at( -1 );
		if ( block[ 0 ] === 'core/buttons' && last?.[ 0 ] === 'core/buttons' ) {
			// FIX: a new group, not the given one changed: a caller still holding `blocks` got
			// its buttons twice (toColumn(), a Row that isn't only buttons).
			const [ name, attributes, inner = [] ] = last;
			return [
				...merged.slice( 0, -1 ),
				[ name, attributes, [ ...inner, ...( block[ 2 ] ?? [] ) ] ],
			];
		}
		return [ ...merged, block ];
	}, [] );
}

// ── The inserter preview ───────────────────────────────────────────────────────────────────────

/** A block as `registerBlockType()`'s `example` takes it. */
export type ExampleBlock = {
	name: string;
	attributes: Record< string, unknown >;
	innerBlocks: ExampleBlock[];
};

/**
 * A block template as the inserter preview's inner blocks: the same blocks, as objects.
 *
 * @param template A block template, from toBlocks().
 */
export function toExampleBlocks( template: BlockTemplate ): ExampleBlock[] {
	return template.map( ( [ name, attributes = {}, inner = [] ] ) => ( {
		name,
		attributes,
		innerBlocks: toExampleBlocks( inner ),
	} ) );
}

/**
 * CONTEXT: a layout in WordPress: a variation of its root block (the Section), starting with core
 * blocks. WordPress editors place core Columns, Heading, Paragraph and Buttons, not our primitives.
 * WHY placeholders, not text: a variation inserts real blocks, and text that looks written would
 * get published (core/hosts/wordpress/parts-to-blocks.ts). Only the preview (`sample`) has text.
 */
import { PROPS as SECTION } from '@/components/page-structure/section/props';
import type { ColumnEditableProps } from '@/components/primitives/column/props';
import type { ColumnsEditableProps } from '@/components/primitives/columns/props';
import { inHost } from '@/core/hosts/read-props';
import {
	groupButtons,
	toExampleBlocks,
	type BlockTemplate,
} from '@/core/hosts/wordpress/parts-to-blocks';
import type { Layout, LayoutNode } from './types.ts';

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

/**
 * A layout's blocks as a WordPress block template. Only the props a node sets are written; the
 * rest are core's own defaults.
 *
 * @param nodes          Blocks in a layout's tree.
 * @param options        How to fill them.
 * @param options.sample Real text instead of placeholders, for a preview that is never saved.
 * @param options.width  This block's width, from the Columns it is in.
 */
export function toBlockTemplate(
	nodes: readonly LayoutNode[],
	{ sample = false, width }: { sample?: boolean; width?: string } = {}
): BlockTemplate {
	const text = ( value: string | undefined, key = 'content' ) =>
		sample ? { [ key ]: value } : { placeholder: value };
	const classOf = ( ...names: ( string | false | undefined )[] ) => {
		const className = names.filter( Boolean ).join( ' ' );
		return className ? { className } : {};
	};

	return nodes.map( ( node ): BlockTemplate[ number ] => {
		switch ( node.block ) {
			case 'Section':
				return [
					'ucf-content/section',
					sectionAttributes( node.props ),
					toBlockTemplate( node.children, { sample } ),
				];
			case 'Columns': {
				const {
					distribution = '1:1',
					gap,
					valign,
					order,
				} = node.props ?? {};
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
							valign !== 'stretch' && {
								verticalAlignment: valign,
							} ),
						...( gap && {
							style: { spacing: { blockGap: GAPS[ gap ] } },
						} ),
					},
					node.children.map(
						( column, index ) =>
							toBlockTemplate( [ column ], {
								sample,
								width: widths[ index ],
							} )[ 0 ]!
					),
				];
			}
			case 'Column': {
				const { attributes, blocks } = toColumn(
					toBlockTemplate( node.children, { sample } ),
					node.props
				);
				return [
					'core/column',
					{ ...( width && { width } ), ...attributes },
					blocks,
				];
			}
			case 'Heading':
				return [
					'core/heading',
					{
						...( node.props.level && {
							level: Number( node.props.level ),
						} ),
						...text( node.props.content ),
						...classOf( node.props.className ),
					},
				];
			case 'Paragraph':
				return [
					'core/paragraph',
					{
						...text( node.props.content ),
						...classOf( node.props.className ),
					},
				];
			case 'Button': {
				const { variant, fontSize, className } = node.props;
				return [
					'core/buttons',
					{},
					[
						[
							'core/button',
							{
								...text( node.props.text, 'text' ),
								...( sample && {
									url: node.props.url ?? '#',
								} ),
								...( fontSize && { fontSize } ),
								// SPEC: Outline is core's style, Text the theme's.
								...classOf(
									className,
									variant &&
										variant !== 'fill' &&
										`is-style-${ variant }`
								),
							},
						],
					],
				];
			}
			default: {
				// FIX: a block added to LayoutNode fails typecheck here until it has a WordPress block.
				const unknown: never = node;
				throw new Error(
					`No WordPress block for ${ JSON.stringify( unknown ) }`
				);
			}
		}
	} );
}

/** The Column's gaps as the theme's spacing presets. SYNC: column/style.css. */
const COLUMN_GAPS: Record< ColumnEditableProps[ 'gap' ], string > = {
	tight: 'var:preset|spacing|20',
	regular: 'var:preset|spacing|40',
	wide: 'var:preset|spacing|60',
};

/**
 * A Column's blocks laid out as its props say, and the attributes for its core Column. A Row's
 * buttons share one core Buttons; anything else in a Row, or a justified Stack, goes in a core
 * Group set to Row or Stack, which justifies as the Column does. Stacked, each button keeps a
 * core Buttons of its own.
 *
 * @param blocks          The Column's blocks.
 * @param props           The Column's props in the layout.
 * @param props.direction Stack or Row.
 * @param props.justify   Where its blocks sit across it.
 * @param props.gap       The space between them.
 */
function toColumn(
	blocks: BlockTemplate,
	{ direction, justify, gap }: Partial< ColumnEditableProps > = {}
): { attributes: Record< string, unknown >; blocks: BlockTemplate } {
	const spacing = gap
		? { style: { spacing: { blockGap: COLUMN_GAPS[ gap ] } } }
		: {};
	const justified = justify && { justifyContent: justify };

	if ( direction !== 'row' ) {
		// SPEC: a Stack treats Space between as Left (column/props.ts).
		if ( ! justify || justify === 'left' || justify === 'space-between' ) {
			return { attributes: spacing, blocks };
		}
		const layout = { type: 'flex', orientation: 'vertical', ...justified };
		return {
			attributes: {},
			blocks: [ [ 'core/group', { layout, ...spacing }, blocks ] ],
		};
	}

	if (
		blocks.length > 0 &&
		blocks.every( ( [ name ] ) => name === 'core/buttons' )
	) {
		const [ name, attributes, inner ] = groupButtons( blocks )[ 0 ]!;
		const group: BlockTemplate[ number ] = [
			name,
			{
				...attributes,
				...( justified && { layout: { type: 'flex', ...justified } } ),
				...spacing,
			},
			inner,
		];
		return { attributes: {}, blocks: [ group ] };
	}
	const layout = {
		type: 'flex',
		flexWrap: 'wrap',
		verticalAlignment: 'center',
		...justified,
	};
	return {
		attributes: {},
		blocks: [ [ 'core/group', { layout, ...spacing }, blocks ] ],
	};
}

/**
 * The Section's attributes a layout sets, without its Puck-only ones.
 * FIX: the Puck-only `anchor` would replace WordPress's own (core/hosts/wordpress/block.tsx).
 *
 * @param props The Section's props in the layout.
 */
function sectionAttributes( props: Record< string, unknown > = {} ) {
	return Object.fromEntries(
		Object.entries( props ).filter(
			( [ key ] ) =>
				key in SECTION &&
				inHost( SECTION[ key as keyof typeof SECTION ], 'wp' )
		)
	);
}

/**
 * A layout as a variation of its root block: the Section, set as the layout sets it, starting with
 * its blocks.
 * UPSTREAM: `@wordpress/blocks` types a variation's inner blocks loosely; registerBlockType() takes
 * this as one of `variations`.
 *
 * @param layout A layout.
 */
export function toVariation( layout: Layout ) {
	const attributes = sectionAttributes( layout.tree.props );
	return {
		name: layout.name,
		title: layout.title,
		description: layout.description,
		attributes,
		innerBlocks: toBlockTemplate( layout.tree.children ),
		example: {
			attributes,
			innerBlocks: toExampleBlocks(
				toBlockTemplate( layout.tree.children, { sample: true } )
			),
		},
		scope: [ 'inserter' ],
	};
}

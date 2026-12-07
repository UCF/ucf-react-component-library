/**
 * CONTEXT: a layout as Puck data: each block as the item Puck stores, its children in `blocks`,
 * the slot every container here names, and each block's defaults filled in.
 * WHY no ids: Puck gives each inserted item its own; one here would be shared by every copy.
 */
import { PROPS as SECTION } from '@/components/page-structure/section/props';
import { PROPS as BUTTON } from '@/components/primitives/button/props';
import { PROPS as COLUMN } from '@/components/primitives/column/props';
import { PROPS as COLUMNS } from '@/components/primitives/columns/props';
import { PROPS as HEADING } from '@/components/primitives/heading/props';
import { PROPS as PARAGRAPH } from '@/components/primitives/paragraph/props';
import { defaultsIn } from '@/core/hosts/read-props';
import type { PuckSlot } from '@/core/hosts/puck/types';
import type { LayoutNode } from './types.ts';

/** Each block's props, for its defaults. */
const PROPS = {
	Section: SECTION,
	Columns: COLUMNS,
	Column: COLUMN,
	Heading: HEADING,
	Paragraph: PARAGRAPH,
	Button: BUTTON,
} as const;

/**
 * A layout's blocks as a Puck slot's contents.
 *
 * @param nodes Blocks in a layout's tree.
 */
export function toPuckSlot( nodes: readonly LayoutNode[] ): PuckSlot {
	return nodes.map( ( node ) => ( {
		type: node.block,
		props: {
			...defaultsIn( PROPS[ node.block ], 'puck' ),
			...node.props,
			...( 'children' in node && {
				blocks: toPuckSlot( node.children ),
			} ),
		},
	} ) );
}

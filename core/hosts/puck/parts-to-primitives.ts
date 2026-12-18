/**
 * Step 6 · Puck · content · parts → primitives, for Puck's templates.
 *
 * SYNC: wp/parts.ts builds the same parts as core blocks; each `type` is the key the README tells
 * hosts to register the primitive under.
 * WHY each part's name, not its preset's sample copy: Puck has no placeholders, so whatever a
 * template holds is published if an editor misses it. A label ("Title") is plainly unfinished;
 * sample copy reads as written, and its facts ("70,674 students") go stale. No sample image and
 * no `#` address, for the same reason.
 */

import { PROPS as COLUMN } from '@/components/primitives/column/props';
import { PROPS as COLUMNS } from '@/components/primitives/columns/props';
import { unhandledPart } from '../../frame/read-parts.ts';
import type { AnyNodeOf, ResolvedPart } from '../../frame/types.ts';
import { defaultsIn } from '../read-props.ts';
import type { PuckSlot } from './types.ts';

/** The Columns' and Column's props, for their defaults. */
const CONTAINERS = { Columns: COLUMNS, Column: COLUMN } as const;

/**
 * The Button primitive's variant for a link or button part.
 *
 * @param part A link or button part.
 */
const variantOf = ( part: ResolvedPart ) => {
	if ( part.kind === 'link' ) {
		return 'text';
	}
	return part.kind === 'button' && part.outline ? 'outline' : 'fill';
};

/**
 * `secondaryButton` → `Secondary button`: a part's name as the text a template starts with.
 *
 * @param part A part.
 */
const labelOf = ( part: ResolvedPart ) => {
	const words = part.part.replace( /([A-Z])/g, ' $1' ).toLowerCase();
	return words.charAt( 0 ).toUpperCase() + words.slice( 1 );
};

/**
 * A tree as the library's primitives: each part, and the Columns around them, their children in
 * `blocks`, the slot each names.
 * WHY no ids: Puck gives each inserted item its own; one here would be shared by every copy.
 *
 * @param nodes A tree, from resolveParts().
 */
export function toPrimitives(
	nodes: readonly AnyNodeOf< ResolvedPart >[]
): PuckSlot {
	return nodes.map( ( part ) => {
		if ( 'block' in part ) {
			return {
				type: part.block,
				props: {
					...defaultsIn( CONTAINERS[ part.block ], 'puck' ),
					...part.props,
					blocks: toPrimitives( part.children ),
				},
			};
		}
		switch ( part.kind ) {
			case 'image':
				return {
					type: 'Image',
					props: {
						url: '',
						alt: '',
						aspectRatio: part.aspectRatio ?? '',
						className: part.className,
					},
				};
			case 'heading':
				return {
					type: 'Heading',
					props: {
						content: labelOf( part ),
						level: String( part.level ),
						className: part.className,
					},
				};
			case 'text':
				return {
					type: 'Paragraph',
					props: {
						content: labelOf( part ),
						className: part.className,
					},
				};
			// Both the Button primitive: a link is its text variant.
			case 'link':
			case 'button':
				return {
					type: 'Button',
					props: {
						text: labelOf( part ),
						url: '',
						linkTarget: '',
						variant: variantOf( part ),
						fontSize: '',
						className: part.className,
					},
				};
			default:
				return unhandledPart( part );
		}
	} );
}

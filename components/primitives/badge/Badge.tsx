/**
 * CONTEXT: the Badge, a primitive: a short uppercase label inside a line of text
 * (docs/architecture.md, "Primitives"). In WordPress, editors apply it to selected text as a
 * rich-text format.
 *
 * Content rules apply: plain React, no runtime imports, no state.
 * SPEC: the theme's Badge format's markup, one class per tone: `badge`, or `badge-{tone}`.
 * SYNC: saved inside posts by that format. Changing it needs a migration of every post with one.
 */
import type { ComponentPropsWithoutRef } from 'react';

import type { BadgeEditableProps, BadgeTone } from './props.ts';

export type BadgeProps = Partial< BadgeEditableProps > &
	Omit< ComponentPropsWithoutRef< 'span' >, 'children' | 'content' >;

/**
 * The class a tone saves.
 * WHY no `ucf-c`: a badge's colors are fixed per tone, not read from the section's roles.
 *
 * @param tone The badge's tone.
 * @return The class it saves.
 */
export function badgeClass( tone: BadgeTone = 'default' ) {
	return tone === 'default' ? 'badge' : `badge-${ tone }`;
}

export default function Badge( {
	content = '',
	tone = 'default',
	className,
	...props
}: BadgeProps ) {
	return (
		<span
			{ ...props }
			className={ [ className, badgeClass( tone ) ]
				.filter( Boolean )
				.join( ' ' ) }
		>
			{ content }
		</span>
	);
}

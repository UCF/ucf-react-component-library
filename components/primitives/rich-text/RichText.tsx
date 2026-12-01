/**
 * CONTEXT: the Rich Text, a primitive: paragraphs and lists an editor formats on Puck's canvas
 * (docs/architecture.md, "Primitives"). In WordPress, editors use core's text blocks instead.
 *
 * Content rules apply: plain React, no runtime imports, no state.
 * WHY a `<div>`: Puck renders a rich-text prop as its own `<div>`s around the HTML, which no
 * `<p>` may hold.
 * WHY no HTML string: `content` is a React node, so this never writes markup it was handed.
 */
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export type RichTextProps = {
	/** The formatted text. */
	content?: ReactNode;
} & Omit< ComponentPropsWithoutRef< 'div' >, 'children' | 'content' >;

export default function RichText( {
	content,
	className,
	...props
}: RichTextProps ) {
	return (
		<div
			{ ...props }
			className={ [ className, 'ucf-c', 'ucf-c-rich-text' ]
				.filter( Boolean )
				.join( ' ' ) }
		>
			{ content }
		</div>
	);
}

/**
 * CONTEXT: a layout as React: each block in its tree as the library's component.
 * Content rules apply: plain React, no hooks, so a layout renders anywhere its blocks do.
 */
import type { ReactElement } from 'react';

import Section from '@/components/page-structure/section/Section';
import Button from '@/components/primitives/button/Button';
import Column from '@/components/primitives/column/Column';
import Columns from '@/components/primitives/columns/Columns';
import Heading, {
	type HeadingLevel,
} from '@/components/primitives/heading/Heading';
import Paragraph from '@/components/primitives/paragraph/Paragraph';
import type { LayoutNode } from './types.ts';

/**
 * One block of a layout, and everything inside it.
 *
 * @param node A block in a layout's tree.
 * @param key  Its place among its siblings.
 */
export function renderLayout( node: LayoutNode, key?: number ): ReactElement {
	const inside =
		'children' in node ? node.children.map( renderLayout ) : null;
	switch ( node.block ) {
		case 'Section':
			return (
				<Section key={ key } { ...node.props }>
					{ inside }
				</Section>
			);
		case 'Columns':
			return (
				<Columns key={ key } { ...node.props }>
					{ inside }
				</Columns>
			);
		case 'Column':
			return (
				<Column key={ key } { ...node.props }>
					{ inside }
				</Column>
			);
		case 'Heading': {
			// WHY: a host stores the level as a string, as Puck's options are.
			const { level, content = '', ...props } = node.props;
			return (
				<Heading
					key={ key }
					{ ...props }
					content={ content }
					level={ Number( level ?? 2 ) as HeadingLevel }
				/>
			);
		}
		case 'Paragraph':
			return (
				<Paragraph
					key={ key }
					{ ...node.props }
					content={ node.props.content ?? '' }
				/>
			);
		case 'Button':
			return (
				<Button
					key={ key }
					{ ...node.props }
					text={ node.props.text ?? '' }
				/>
			);
	}
}

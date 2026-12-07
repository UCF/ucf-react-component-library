/**
 * CONTEXT: the Call to Action in Puck: a Section starting with the layout's blocks inside it.
 * SYNC: the blocks are registered under the keys the README gives (Columns, Column, Heading…).
 */
import { withTemplate } from '@/components/page-structure/section/hosts/puck/config';
import { toPuckSlot } from '../../../to-puck.ts';
import { LAYOUT } from '../../layout.ts';

const section = withTemplate( toPuckSlot( LAYOUT.tree.children ) );

// WHY typed as the Section: `as const` on the layout narrows its props to the layout's values.
const config: typeof section = {
	...section,
	label: LAYOUT.title,
	defaultProps: { ...section.defaultProps, ...LAYOUT.tree.props },
};

export default config;

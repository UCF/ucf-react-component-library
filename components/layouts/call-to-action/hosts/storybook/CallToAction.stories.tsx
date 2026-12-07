/** CONTEXT: the Call to Action layout, rendered from its tree. */
import type { Meta, StoryObj } from '@storybook/react-vite';

import '@/components/page-structure/section/style.css';
import '@/components/primitives/button/style.css';
import '@/components/primitives/column/style.css';
import '@/components/primitives/columns/style.css';
import '@/components/primitives/heading/style.css';
import '@/components/primitives/paragraph/style.css';
import type { Composition } from '@/core/design/compositions';
import { renderLayout } from '../../../render.tsx';
import { LAYOUT } from '../../layout.ts';

const meta = {
	// SYNC: the group names and tags are explained in .storybook/preview.ts.
	title: 'Layouts/Call to Action',
	tags: [ 'ssr' ],
	// WHY section: false: the layout is a Section, so no Section goes around it.
	parameters: { section: false },
	// WHY: gold, as designed, until the Composition menu picks another color.
	render: ( _, { globals } ) =>
		renderLayout( {
			...LAYOUT.tree,
			props: {
				...LAYOUT.tree.props,
				...( globals.composition && {
					composition: globals.composition as Composition,
				} ),
			},
		} ),
} satisfies Meta;

export default meta;

export const Default: StoryObj< typeof meta > = {};

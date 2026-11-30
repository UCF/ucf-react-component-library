/** CONTEXT: the Call to Action layout, rendered from its tree. */
import type { Meta, StoryObj } from '@storybook/react-vite';

import '@/components/content/section/style.css';
import '@/components/primitives/button/style.css';
import '@/components/primitives/column/style.css';
import '@/components/primitives/columns/style.css';
import '@/components/primitives/heading/style.css';
import '@/components/primitives/paragraph/style.css';
import { renderLayout } from '../../../render.tsx';
import { LAYOUT } from '../../layout.ts';

const meta = {
	// SYNC: the group names and tags are explained in .storybook/preview.ts.
	title: 'Layouts/Call to Action',
	tags: [ 'server' ],
	render: () => renderLayout( LAYOUT.tree ),
} satisfies Meta;

export default meta;

export const Default: StoryObj< typeof meta > = {};

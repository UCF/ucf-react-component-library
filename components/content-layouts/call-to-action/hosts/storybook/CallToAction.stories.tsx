/**
 * The Call to Action: what a new one starts with, with its sample text, and its props as controls.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';

import '@/components/primitives/column/style.css';
import '@/components/primitives/columns/style.css';
import { resolveParts } from '@/core/frame/read-parts';
import { defaultsIn } from '@/core/hosts/read-props';
import { argTypesOf } from '@/core/hosts/storybook/props-to-controls';
import { renderParts } from '@/core/hosts/storybook/parts-to-samples';
import CallToAction from '../../CallToAction.tsx';
import { PARTS } from '../../frame/parts.ts';
import { DEFAULT_PRESET } from '../../frame/presets.ts';
import { PROPS } from '../../props.ts';
import '../../style.css';

const meta = {
	// SYNC: the group names and tags are explained in .storybook/preview.ts.
	title: 'Content Layouts (SSR)/Call to Action',
	tags: [ 'ssr' ],
	component: CallToAction,
	// WHY the defaults: what a new Call to Action starts with in WordPress and Puck.
	args: defaultsIn( PROPS, 'puck' ),
	argTypes: argTypesOf( PROPS ),
	render: ( args ) => (
		<CallToAction { ...args }>
			{ renderParts( resolveParts( PARTS, DEFAULT_PRESET.parts ) ) }
		</CallToAction>
	),
} satisfies Meta< typeof CallToAction >;

export default meta;

type Story = StoryObj< typeof meta >;

/** Its text beside its buttons, stacked on a narrow screen. */
export const Default: Story = {};

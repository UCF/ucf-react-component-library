import type { Meta, StoryObj } from '@storybook/react-vite';

import { defaultsIn } from '@/core/hosts/read-props';
import { argTypesOf } from '@/core/hosts/storybook/props-to-controls';
import Paragraph from '@/components/primitives/paragraph/Paragraph';
import Badge from '../../Badge.tsx';
import { PROPS } from '../../props.ts';
import '@/components/primitives/paragraph/style.css';
import '../../style.css';

const meta = {
	// SYNC: the group names and tags are explained in .storybook/preview.ts.
	title: 'Primitives/Badge',
	tags: [ 'server' ],
	component: Badge,
	args: defaultsIn( PROPS, 'puck' ),
	argTypes: argTypesOf( PROPS ),
	// WHY in a Paragraph: a badge sits in a line of text. Its classes aren't `ucf-c-*`, which
	// .storybook/vitest.setup.ts looks for.
	decorators: [
		( Story ) => (
			<Paragraph
				content={
					<>
						Applications open in March <Story />
					</>
				}
			/>
		),
	],
} satisfies Meta< typeof Badge >;

export default meta;

type Story = StoryObj< typeof meta >;

export const Default: Story = {};

/** Every tone. */
export const Tones: Story = {
	render: () => (
		<>
			{ PROPS.tone.options.map( ( { value, label } ) => (
				<span key={ value }>
					<Badge content={ label } tone={ value } />{ ' ' }
				</span>
			) ) }
		</>
	),
};

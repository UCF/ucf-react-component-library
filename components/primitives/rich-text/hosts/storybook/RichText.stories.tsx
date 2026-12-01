import type { Meta, StoryObj } from '@storybook/react-vite';

import Badge from '@/components/primitives/badge/Badge';
import RichText from '../../RichText.tsx';
import '@/components/primitives/badge/style.css';
import '../../style.css';

// WHY written as JSX, not the props' HTML default: the component renders nodes, never a string.
const meta = {
	// SYNC: the group names and tags are explained in .storybook/preview.ts.
	title: 'Primitives/Rich Text',
	tags: [ 'server' ],
	component: RichText,
	args: {
		content: (
			<>
				<p>
					Explore more than 100 bachelor’s programs, taught by faculty
					who put undergraduate teaching first.{ ' ' }
					<Badge content="New" tone="gold" />
				</p>
				<ul>
					<li>
						Apply by <strong>May 1</strong> for the fall term.
					</li>
					<li>
						Visit campus or take a <a href="#tour">virtual tour</a>.
					</li>
				</ul>
				<p>
					Questions? <em>Admissions</em> answers within a day.
				</p>
			</>
		),
	},
	argTypes: { content: { control: false } },
} satisfies Meta< typeof RichText >;

export default meta;

type Story = StoryObj< typeof meta >;

export const Default: Story = {};

/** A numbered list. */
export const Ordered: Story = {
	args: {
		content: (
			<ol>
				<li>Submit the application.</li>
				<li>Send your transcripts.</li>
				<li>Check your status online.</li>
			</ol>
		),
	},
};

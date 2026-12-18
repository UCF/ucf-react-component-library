/**
 * The page Storybook opens on.
 * WHY a story of its own: Storybook selects the first entry on load and opens the groups around
 * it. One story alone has no group, so every group starts closed (manager.ts).
 * SYNC: the groups are preview.ts's storySort.
 * WHY our primitives: every story renders a component (vitest.setup.ts), and the page looks
 * like the library it introduces.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';

import Column from '../components/primitives/column/Column.tsx';
import '../components/primitives/column/style.css';
import Columns from '../components/primitives/columns/Columns.tsx';
import '../components/primitives/columns/style.css';
import Heading from '../components/primitives/heading/Heading.tsx';
import '../components/primitives/heading/style.css';
import Paragraph from '../components/primitives/paragraph/Paragraph.tsx';
import '../components/primitives/paragraph/style.css';

const GROUPS = [
	[
		'Content Units (SSR)',
		'Blocks editors fill in. Saved as HTML; no JavaScript.',
	],
	[
		'Content Layouts (SSR)',
		'Ready-made sections to start a page from, placed in a Section.',
	],
	[
		'Live (SSR)',
		'Fetch their data on the server, fresh on each page load.',
	],
	[
		'Interactive (CSR)',
		'Tools visitors interact with, keeping their state in the browser.',
	],
	[
		'Page Structure',
		'The structure that creates a page’s content areas and helps visitors move between them.',
	],
	[ 'Primitives', 'The basic building blocks content is made from.' ],
] as const;

const meta = {
	title: 'Welcome',
	render: () => (
		<Column gap="wide">
			<Columns distribution="2:1">
				<Column>
					<Heading level={ 1 } content="UCF Component Library" />
					<Paragraph content="Every component, in every design. Pick a group in the sidebar, then use the Composition menu in the toolbar to see it on each section color." />
				</Column>
			</Columns>
			<Columns distribution="1:1:1">
				{ GROUPS.map( ( [ name, about ] ) => (
					<Column key={ name } gap="tight">
						<Heading
							level={ 2 }
							content={ name }
							// WHY h2 at h3's size: the outline goes h1 → h2, but at h2's size six
							// names crowd the title.
							style={ {
								fontSize: 'var(--ucf-font-size-heading-3)',
							} }
						/>
						<Paragraph content={ about } />
					</Column>
				) ) }
			</Columns>
		</Column>
	),
} satisfies Meta;

export default meta;

export const Welcome: StoryObj< typeof meta > = {};

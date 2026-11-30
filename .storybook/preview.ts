/**
 * What every story loads: the token values and the compositions, as a React host would.
 *
 * SYNC: `npm run storybook` runs build:tokens first, which writes dist/tokens/base.css.
 */
import type { Decorator, Preview } from '@storybook/react-vite';
import { createElement } from 'react';

import Section from '../components/content/section/Section.tsx';
import type { SectionProps } from '../components/content/section/Section.tsx';
import type { Composition } from '../core/design/compositions.ts';
import '../components/content/section/style.css';
import tokens from '../tokens/tokens.json';
import { STORYBOOK_VIEWPORTS } from './viewports.mts';
// WHY base.css, not the package's ucf.css: stories import their component's source style.css,
// so a CSS edit shows without rebuilding the package.
import '../dist/tokens/base.css';
// WHY: headings and copy in a story look as they do on a UCF page, as in the block theme.
import '../dist/tokens/elements.css';

// WHY read from tokens.json: a composition added there shows up in the toolbar with no
// second edit.
const compositions = Object.entries( tokens.composition )
	.filter( ( [ key ] ) => ! key.startsWith( '$' ) )
	.map( ( [ value, c ] ) => ( {
		value,
		title:
			typeof c === 'object' && '$extensions' in c
				? c.$extensions[ 'edu.ucf' ].name
				: value,
	} ) );

// WHY every story inside the real Section: that is how a page places a component, in a band
// that sets the composition, so a story shows the component as it will look. Every role in it
// re-resolves from the Section, and the element styles apply inside it.
// A story that is a Section itself (components/content/section/hosts/storybook/) sets
// `parameters.section: false`.
// A story that is a band of its own (the Hero) sets `parameters.section` to the Section props
// it needs, e.g. `{ width: 'wide', spacing: 'compact' }`, so it isn't framed like a card.
const withSection: Decorator = ( Story, context ) =>
	context.parameters.section === false
		? createElement( Story )
		: createElement(
				Section,
				{
					composition: ( context.globals.composition ??
						'light' ) as Composition,
					width: ( context.globals.width ??
						'default' ) as SectionProps[ 'width' ],
					...( context.parameters.section as
						Partial< SectionProps > | undefined ),
				},
				createElement( Story )
			);

const preview: Preview = {
	globalTypes: {
		composition: {
			description: 'The section background the component sits on',
			toolbar: {
				title: 'Composition',
				icon: 'paintbrush',
				items: compositions,
				dynamicTitle: true,
			},
		},
		// The width of the Section around each story: its Default (the theme's wide size) or
		// Constrained (the reading width), to see a component at either.
		width: {
			description:
				'The content width of the Section the component sits in',
			toolbar: {
				title: 'Width',
				icon: 'expandalt',
				items: [
					{ value: 'default', title: 'Default' },
					{ value: 'constrained', title: 'Constrained' },
				],
				dynamicTitle: true,
			},
		},
	},
	// WHY from the environment: the story tests run once per composition (vitest.config.mts).
	// In Storybook itself it is unset, so stories open on Light.
	initialGlobals: {
		composition: import.meta.env.VITE_UCF_COMPOSITION ?? 'light',
		width: 'default',
		// FIX: the story tests' width (.storybook/viewports.mts says why). Unset in Storybook.
		...( import.meta.env.VITE_UCF_VIEWPORT
			? {
					viewport: {
						value: `ucf-${ import.meta.env.VITE_UCF_VIEWPORT }`,
						isRotated: false,
					},
				}
			: {} ),
	},
	decorators: [ withSection ],
	parameters: {
		// The three tested widths, in Storybook's viewport menu as in the story tests.
		viewport: { options: STORYBOOK_VIEWPORTS },
		// WHY fullscreen: the Section is a full-width band with its own padding.
		layout: 'fullscreen',
		// WHY: content, live, interactive, the order the architecture doc explains them in.
		// Each group says where its components render (docs/architecture.md, "Three kinds of
		// component"): Content (Server) and Live (Server) work without JavaScript; Interactive
		// (Client) needs it. Each component's meta also carries a `server` or `client` tag, so the sidebar's
		// tag filter can show one kind. Primitives (primitives/), the pieces components are
		// built from, come first and carry `server`: they render without JavaScript. Layouts
		// (layouts/), arrangements of primitives, follow them.
		options: {
			storySort: {
				order: [
					'Primitives',
					'Layouts',
					'Content (Server)',
					'Live (Server)',
					'Interactive (Client)',
				],
			},
		},
		a11y: {
			// WHY 'error': an accessibility violation fails the story, the way a test would.
			test: 'error',
		},
	},
};

export default preview;

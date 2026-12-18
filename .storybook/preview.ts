/**
 * What every story loads: the token values and the compositions, as a React host would.
 *
 * SYNC: `npm run storybook` runs build:tokens first, which writes dist/tokens/base.css.
 */
import type { Decorator, Preview } from '@storybook/react-vite';
import { createElement } from 'react';

import Section from '../components/page-structure/section/Section.tsx';
import type { SectionProps } from '../components/page-structure/section/Section.tsx';
import type { Composition } from '../core/design/compositions.ts';
import '../components/page-structure/section/style.css';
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
// A story that is a Section itself (components/page-structure/section/hosts/storybook/) sets
// `parameters.section: false`.
// A story that is a band with colors of its own (the Hero) sets `parameters.section: 'own'`:
// no Section around it; it reads the Composition menu itself where it can.
// A story that needs other Section props sets `parameters.section` to them, e.g.
// `{ width: 'wide' }`.
// SYNC: vitest.setup.ts checks a story with its own colors only for a component.
const withSection: Decorator = ( Story, context ) => {
	if ( context.parameters.section === false ) {
		return createElement( Story );
	}
	if ( context.parameters.section === 'own' ) {
		return createElement(
			'div',
			{ 'data-own-composition': '' },
			createElement( Story )
		);
	}
	return createElement(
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
};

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
	// In Storybook itself it is unset, so stories open on Light, and a story with colors of its
	// own (the Columns' gold Section) opens on those until the menu picks one.
	initialGlobals: {
		...( import.meta.env.VITE_UCF_COMPOSITION && {
			composition: import.meta.env.VITE_UCF_COMPOSITION,
		} ),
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
		// component"): Content Units (SSR), Content Layouts (SSR) and Live (SSR) work without
		// JavaScript; Interactive (CSR) needs it. Each group is named for its bucket
		// (content-units/, content-layouts/). Each component's meta also carries an `ssr` or `csr`
		// tag, so the sidebar's tag filter can show one kind. Then Page Structure
		// (page-structure/), the content components a page is built from; and last Primitives
		// (primitives/), the pieces components are built from.
		// Primitives carry `ssr`: they render without JavaScript.
		// SYNC: .storybook/manager.ts collapses each of these groups.
		options: {
			storySort: {
				order: [
					'Welcome',
					'Content Units (SSR)',
					'Content Layouts (SSR)',
					'Live (SSR)',
					'Interactive (CSR)',
					'Page Structure',
					'Primitives',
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

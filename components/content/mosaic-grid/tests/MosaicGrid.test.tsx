/**
 * The markup contract: WordPress's serializer and React DOM's produce the same HTML, and it
 * matches the committed snapshot. See components/content/highlight/tests/Highlight.test.tsx for
 * why.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderToString } from '@wordpress/element';

import MosaicGrid, { type MosaicGridProps } from '../MosaicGrid.tsx';
import { PARTS } from '../frame/parts.ts';
import { PRESETS } from '../frame/presets.ts';

// What `useBlockProps.save()` adds for this block.
// SYNC: the block name in wp/block.json.
const WP_WRAPPER = { className: 'wp-block-ucf-content-mosaic-grid' };

const cases: Record< string, MosaicGridProps > = {
	defaults: {},
	// Each preset's props.
	...Object.fromEntries(
		PRESETS.map( ( preset ) => [
			`the ${ preset.name } preset`,
			preset.props,
		] )
	),
};

describe( 'MosaicGrid', () => {
	for ( const [ name, props ] of Object.entries( cases ) ) {
		it( `renders the same in WordPress and React: ${ name }`, () => {
			const element = (
				<MosaicGrid { ...WP_WRAPPER } { ...props }>
					<p>Content</p>
				</MosaicGrid>
			);
			const html = renderToStaticMarkup( element );

			expect( renderToString( element ) ).toBe( html );
			expect( html ).toMatchSnapshot();
		} );
	}

	// WHY: WordPress and Puck each edit the content through their own element. If the markup
	// rendered its children anywhere else, blocks dropped in would land outside it.
	it( 'renders its content area as the element a host passes for it', () => {
		const Zone = ( props: object ) => <div data-zone="" { ...props } />;
		expect(
			renderToStaticMarkup(
				<MosaicGrid.port.Frame areas={ { content: Zone } } />
			)
		).toContain( '<div data-zone="" class="ucf-c-mosaic-grid__content">' );
	} );
} );

// WHY: a part class with no rule does nothing; an editor who picks it sees no change.
it( 'styles every part class', () => {
	const css = readFileSync(
		new URL( '../style.css', import.meta.url ),
		'utf8'
	);
	// WHY the wider type: a part with no class of its own (a button) is left out.
	const partDefinitions: { kind: string; className?: string }[] =
		Object.values( PARTS );
	const unstyled = partDefinitions
		.map( ( definition ) => definition.className )
		.filter(
			( className ): className is string =>
				Boolean( className ) && ! css.includes( `.${ className }` )
		);
	expect( unstyled ).toEqual( [] );
} );

import { MosaicGridImage, MosaicGridIntro } from '../MosaicGridTiles.tsx';
it( 'does not create an unnamed image link', () => {
	expect(
		renderToStaticMarkup(
			<MosaicGridImage imageSrc="/photo.jpg" href="/test" />
		)
	).not.toContain( '<a ' );
} );
it( 'rejects unsafe intro URLs', () => {
	expect(
		renderToStaticMarkup(
			<MosaicGridIntro title="Intro" href="javascript:alert(1)" />
		)
	).not.toContain( '<a ' );
} );

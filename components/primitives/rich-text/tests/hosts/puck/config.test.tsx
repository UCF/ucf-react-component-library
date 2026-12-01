// @vitest-environment happy-dom
/**
 * The Rich Text's Puck config through Puck's own `<Render>`: a saved page's HTML comes out with
 * its formats and badges, inside our `<div>`.
 */
import { Render, type Config } from '@puckeditor/core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, expect, it } from 'vitest';

import config from '../../../hosts/puck/config.tsx';

// UPSTREAM: React 18 warns about act() unless the test environment says it supports it.
beforeAll( () => {
	(
		globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
	 ).IS_REACT_ACT_ENVIRONMENT = true;
} );

let unmount = () => {};
afterEach( () => unmount() );

/**
 * A page holding one Rich Text, rendered by Puck once its lazy rich-text renderer has loaded.
 *
 * @param content The stored HTML.
 */
async function render( content: string ) {
	const element = document.createElement( 'div' );
	const root = createRoot( element );
	unmount = () => act( () => root.unmount() );
	await act( async () => {
		root.render(
			<Render
				config={
					{ components: { RichText: config } } as unknown as Config
				}
				data={ {
					root: { props: {} },
					content: [
						{
							type: 'RichText',
							props: { id: 'probe', content: PROBE },
						},
						{ type: 'RichText', props: { id: 'r1', content } },
					],
				} }
			/>
		);
	} );
	// UPSTREAM: Puck loads its renderer with React.lazy, and its fallback writes the HTML
	// unparsed. The probe's heading turns into a paragraph only once the renderer runs.
	// SYNC: needs headings off in core/hosts/puck/richtext-field.tsx.
	const found = () => element.querySelectorAll( '.rich-text' );
	for (
		let tries = 0;
		found()[ 0 ]?.innerHTML === PROBE && tries < 100;
		tries++
	) {
		await act(
			() => new Promise( ( resolve ) => setTimeout( resolve, 10 ) )
		);
	}
	const [ probe, rendered ] = found();
	expect( probe?.innerHTML ).toBe( '<p>Probe</p>' );
	expect( rendered?.closest( '.ucf-c-rich-text' ) ).not.toBeNull();
	return rendered?.innerHTML;
}

const PROBE = '<h2>Probe</h2>';

it( 'keeps a saved badge and the editor’s formats', async () => {
	const saved =
		'<p>Apply by <strong>May 1</strong> <span class="badge-gold">New</span></p>';
	expect( await render( saved ) ).toBe( saved );
} );

it( 'drops what its field turns off', async () => {
	expect(
		await render( '<blockquote><p>Quote</p></blockquote><p>Text</p>' )
	).toBe( '<p>Quote</p><p>Text</p>' );
} );

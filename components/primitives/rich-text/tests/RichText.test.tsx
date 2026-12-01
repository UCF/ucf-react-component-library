/**
 * The markup contract: WordPress's serializer and React DOM's give the same HTML, and it
 * matches the snapshot.
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderToString } from '@wordpress/element';

import RichText from '../RichText.tsx';

describe( 'RichText', () => {
	it( 'renders the same in WordPress and React', () => {
		const element = (
			<RichText
				content={
					<>
						<p>
							Apply by <strong>May 1</strong>.
						</p>
						<ul>
							<li>Visit campus.</li>
						</ul>
					</>
				}
			/>
		);
		const html = renderToStaticMarkup( element );

		expect( renderToString( element ) ).toBe( html );
		expect( html ).toMatchSnapshot();
	} );

	// WHY: a site passing stored HTML must not get it written as markup.
	it( 'shows a string as text, never as markup', () => {
		expect(
			renderToStaticMarkup(
				<RichText content={ '<script>alert( 1 )</script>' } />
			)
		).not.toContain( '<script' );
	} );
} );

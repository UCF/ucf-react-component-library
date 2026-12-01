// @vitest-environment happy-dom
/**
 * The Badge's TipTap mark reads and writes Badge.tsx's markup, so a badge saved in Puck and one
 * saved by the theme's WordPress format are the same HTML.
 *
 * Both of Puck's paths: `<Render>` re-reads the stored HTML with `@tiptap/html`, and the editor
 * applies the mark to a selection.
 */
import { Editor } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import { generateHTML, generateJSON } from '@tiptap/html';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { MARKS } from '@/core/hosts/puck/marks';
import Badge from '../../../Badge.tsx';
import { PROPS } from '../../../props.ts';

const BASE = [ Document, Paragraph, Text ];

// The markup a post holds: a line of text with a badge in it.
const line = ( badge: string ) => `<p>Applications open ${ badge }</p>`;

describe( 'the Badge mark', () => {
	for ( const { value: tone } of PROPS.tone.options ) {
		it( `keeps the ${ tone } badge when Puck renders it`, () => {
			const html = line(
				renderToStaticMarkup( <Badge content="New" tone={ tone } /> )
			);
			const extensions = [ ...BASE, ...MARKS ];

			expect(
				generateHTML( generateJSON( html, extensions ), extensions )
			).toBe( html );
		} );
	}

	it( 'writes Badge.tsx’s markup when an editor applies it', () => {
		const editor = new Editor( {
			extensions: [ ...BASE, ...MARKS ],
			content: '<p>Applications open New</p>',
		} );
		// "New" is the last three characters, positions 19 to 22.
		editor
			.chain()
			.setTextSelection( { from: 19, to: 22 } )
			.setMark( 'ucfBadge', { tone: 'gold' } )
			.run();

		expect( editor.getHTML() ).toBe(
			line( renderToStaticMarkup( <Badge content="New" tone="gold" /> ) )
		);
		editor.destroy();
	} );

	// UPSTREAM: why every richtext field must list MARKS. Without them the span goes, the text
	// stays.
	it( 'is dropped by a field without it', () => {
		const html = line( '<span class="badge-gold">New</span>' );

		expect( generateHTML( generateJSON( html, BASE ), BASE ) ).toBe(
			line( 'New' )
		);
	} );
} );

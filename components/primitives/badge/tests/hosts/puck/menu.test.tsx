// @vitest-environment happy-dom
/**
 * The Badge's control in a Puck rich-text menu applies, changes and clears a badge on the
 * selected text, writing Badge.tsx's markup.
 */
import { Editor } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { MARKS } from '@/core/hosts/puck/marks';
import BadgeMenu from '../../../hosts/puck/menu.tsx';

// UPSTREAM: React 18 warns about act() unless the test environment says it supports it.
beforeAll( () => {
	(
		globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
	 ).IS_REACT_ACT_ENVIRONMENT = true;
} );

let cleanup = () => {};
afterEach( () => cleanup() );

/**
 * An editor holding "Applications open New", with "New" selected, and the control for it.
 */
async function setup() {
	const editor = new Editor( {
		extensions: [ Document, Paragraph, Text, ...MARKS ],
		content: '<p>Applications open New</p>',
	} );
	editor.commands.setTextSelection( { from: 19, to: 22 } );

	const element = document.createElement( 'div' );
	const root = createRoot( element );
	const draw = () => root.render( <BadgeMenu editor={ editor } /> );
	await act( async () => draw() );
	cleanup = () => {
		act( () => root.unmount() );
		editor.destroy();
	};

	/**
	 * Picks a tone in the select, as an editor would.
	 *
	 * @param tone A tone, or '' for none.
	 */
	const pick = async ( tone: string ) => {
		const select = element.querySelector( 'select' )!;
		select.value = tone;
		await act( async () => {
			select.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		} );
		// WHY: Puck draws the menu again after every change, so the select shows the new tone.
		await act( async () => draw() );
	};

	return { editor, element, pick };
}

it( 'applies a tone to the selected text', async () => {
	const { editor, element, pick } = await setup();
	await pick( 'gold' );

	expect( editor.getHTML() ).toBe(
		'<p>Applications open <span class="badge-gold">New</span></p>'
	);
	expect( element.querySelector( 'select' )!.value ).toBe( 'gold' );
} );

it( 'changes a badge’s tone, and clears it', async () => {
	const { editor, pick } = await setup();
	await pick( 'gold' );
	await pick( 'blue' );

	expect( editor.getHTML() ).toBe(
		'<p>Applications open <span class="badge-blue">New</span></p>'
	);

	await pick( '' );

	expect( editor.getHTML() ).toBe( '<p>Applications open New</p>' );
} );

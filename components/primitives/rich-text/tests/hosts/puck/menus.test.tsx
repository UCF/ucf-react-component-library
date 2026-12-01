// @vitest-environment happy-dom
/**
 * The Rich Text's menus, from `withRichTextMenu()`: Puck's own menu around only the controls the
 * field allows, and the Badge's, all inside the element Puck marks as its menu.
 */
import type { ComponentConfig, RichTextMenu } from '@puckeditor/core';
import { Editor } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, expect, it } from 'vitest';

import { MARKS } from '@/core/hosts/puck/marks';
import type {
	PuckRichtextField,
	PuckRichTextMenu,
} from '@/core/hosts/puck/types';
import config, { withRichTextMenu } from '../../../hosts/puck/config.tsx';

// Type check: Puck's real menu fits, and the result is a valid config. WHY a cast: types only.
withRichTextMenu(
	null as unknown as typeof RichTextMenu
) satisfies ComponentConfig< typeof config.defaultProps >;

// UPSTREAM: React 18 warns about act() unless the test environment says it supports it.
beforeAll( () => {
	(
		globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
	 ).IS_REACT_ACT_ENVIRONMENT = true;
} );

/**
 * A stand-in control: a button named for it.
 *
 * @param name The control's name.
 */
const control = ( name: string ) => () => <button>{ name }</button>;

// Stand-ins for Puck's menu, which needs Puck's editor. The root carries Puck's marker, as
// `RichTextMenu` does.
const Menu = Object.assign(
	( { children }: { children: ReactNode } ) => (
		<div data-puck-rte-menu="">{ children }</div>
	),
	{
		Group: ( { children }: { children: ReactNode } ) => (
			<div className="group">{ children }</div>
		),
		Bold: control( 'Bold' ),
		Italic: control( 'Italic' ),
		ListSelect: control( 'List' ),
	}
) satisfies PuckRichTextMenu;

let cleanup = () => {};
afterEach( () => cleanup() );

/**
 * Draws one of the field's menus.
 *
 * @param which `renderInlineMenu` or `renderMenu`.
 */
async function draw( which: 'renderInlineMenu' | 'renderMenu' ) {
	const field = withRichTextMenu( Menu ).fields.content as PuckRichtextField;
	const editor = new Editor( {
		extensions: [ Document, Paragraph, Text, ...MARKS ],
	} );
	const element = document.createElement( 'div' );
	const root = createRoot( element );
	await act( async () =>
		root.render(
			<>
				{ field[ which ]!( {
					children: <button>Underline</button>,
					editor,
					readOnly: false,
				} ) }
			</>
		)
	);
	cleanup = () => {
		act( () => root.unmount() );
		editor.destroy();
	};
	const buttons = [ ...element.querySelectorAll( 'button' ) ].map(
		( button ) => button.textContent
	);
	return { element, buttons };
}

it( 'keeps every control inside Puck’s marked menu', async () => {
	const { element } = await draw( 'renderInlineMenu' );
	const select = element.querySelector( 'select' );

	expect( select?.getAttribute( 'aria-label' ) ).toBe( 'Badge' );
	expect( select?.closest( '[data-puck-rte-menu]' ) ).not.toBeNull();
	expect(
		[ ...element.querySelectorAll( 'button' ) ].every( ( button ) =>
			button.closest( '[data-puck-rte-menu]' )
		)
	).toBe( true );
} );

it( 'shows only the controls the field allows', async () => {
	expect( ( await draw( 'renderInlineMenu' ) ).buttons ).toEqual( [
		'Bold',
		'Italic',
	] );
	expect( ( await draw( 'renderMenu' ) ).buttons ).toEqual( [
		'List',
		'Bold',
		'Italic',
	] );
} );

// WHY: without Puck's menu, Puck's own defaults are safer than a menu that loses the selection.
it( 'leaves Puck’s menus alone until given Puck’s menu', () => {
	const field = config.fields.content as PuckRichtextField;

	expect( field.renderMenu ).toBeUndefined();
	expect( field.renderInlineMenu ).toBeUndefined();
} );

/**
 * Step 6 · Puck · a rich-text prop (`control: 'rich'`) → Puck's `richtext` field.
 *
 * Edited on the canvas: editors select text and format it. Our marks and their controls are in
 * both menus, the one over the selection and the sidebar field's.
 */
import type { RichTextProp } from '../prop-definitions.ts';
import { MARK_MENUS, MARKS } from './marks.ts';
import type { PuckRichtextField } from './types.ts';

/**
 * Puck's menu, then one control per mark.
 *
 * @param props          What Puck passes a menu.
 * @param props.children Puck's own controls.
 * @param props.editor   The field's editor.
 * @param props.readOnly Whether the field is locked.
 */
const menu: NonNullable< PuckRichtextField[ 'renderMenu' ] > = ( {
	children,
	editor,
	readOnly,
} ) => (
	<>
		{ children }
		{ MARK_MENUS.map( ( Menu, index ) => (
			<Menu key={ index } editor={ editor } readOnly={ readOnly } />
		) ) }
	</>
);

/**
 * A rich-text prop as a Puck field.
 *
 * @param definition The prop.
 */
export function richtextField( definition: RichTextProp ): PuckRichtextField {
	return {
		type: 'richtext',
		label: definition.label,
		contentEditable: true,
		// SPEC: the theme's editor policy: bold, italic and links, in paragraphs and lists.
		// Headings, quotes, code and rules are primitives of their own.
		options: {
			blockquote: false,
			code: false,
			codeBlock: false,
			heading: false,
			horizontalRule: false,
			strike: false,
			textAlign: false,
			underline: false,
		},
		tiptap: { extensions: MARKS },
		renderMenu: menu,
		renderInlineMenu: menu,
	};
}

/**
 * Step 6 · Puck · a rich-text prop (`control: 'rich'`) → Puck's `richtext` field.
 *
 * Edited on the canvas: editors select text and format it. `richtextMenus()` adds our marks'
 * controls to both menus, the one over the selection and the sidebar field's.
 */
import type { RichTextProp } from '../prop-definitions.ts';
import { MARK_MENUS, MARKS } from './marks.ts';
import type { PuckRichtextField, PuckRichTextMenu } from './types.ts';

/**
 * A rich-text prop as a Puck field, with Puck's own menus until `richtextMenus()` replaces them.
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
	};
}

/**
 * A rich-text field's two menus: only the controls its options allow, then our marks'.
 * WHY not Puck's `children`: they include controls the field turns off (Underline).
 * UPSTREAM: Puck 0.24's menu has no link control; links come in by pasting.
 *
 * @param Menu Puck's `RichTextMenu`, from the site.
 */
export function richtextMenus(
	Menu: PuckRichTextMenu
): Required< Pick< PuckRichtextField, 'renderMenu' | 'renderInlineMenu' > > {
	const marks = ( {
		editor,
		readOnly,
	}: Parameters<
		NonNullable< PuckRichtextField[ 'renderMenu' ] >
	>[ 0 ] ) => (
		<Menu.Group>
			{ MARK_MENUS.map( ( MarkMenu, index ) => (
				<MarkMenu
					key={ index }
					editor={ editor }
					readOnly={ readOnly }
				/>
			) ) }
		</Menu.Group>
	);

	return {
		renderInlineMenu: ( props ) => (
			<Menu>
				<Menu.Group>
					<Menu.Bold />
					<Menu.Italic />
				</Menu.Group>
				{ marks( props ) }
			</Menu>
		),
		renderMenu: ( props ) => (
			<Menu>
				<Menu.Group>
					<Menu.ListSelect />
				</Menu.Group>
				<Menu.Group>
					<Menu.Bold />
					<Menu.Italic />
				</Menu.Group>
				{ marks( props ) }
			</Menu>
		),
	};
}

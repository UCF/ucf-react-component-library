/**
 * The Badge's control in a Puck rich-text field's menus: a tone for the selected text, or none.
 *
 * WHY a plain select, not Puck's `RichTextMenu.Control`: the library doesn't import Puck at
 * runtime (core/hosts/puck/types.ts).
 */
import type { Editor } from '@tiptap/core';

import { PROPS } from '../../props.ts';
import BadgeMark from './mark.ts';

export default function BadgeMenu( {
	editor,
	readOnly,
}: {
	editor: Editor | null;
	readOnly?: boolean;
} ) {
	if ( ! editor ) {
		return null;
	}

	const name = BadgeMark.name;
	const tone = editor.isActive( name )
		? String( editor.getAttributes( name ).tone )
		: '';

	return (
		<select
			aria-label="Badge"
			disabled={ readOnly }
			value={ tone }
			onChange={ ( event ) => {
				// WHY extendMarkRange: with the cursor inside a badge, change or clear all of it.
				const chain = editor.chain().focus().extendMarkRange( name );
				const next = event.target.value;
				( next
					? chain.setMark( name, { tone: next } )
					: chain.unsetMark( name )
				).run();
			} }
		>
			<option value="">No badge</option>
			{ PROPS.tone.options.map( ( { value, label } ) => (
				<option key={ value } value={ value }>
					{ label }
				</option>
			) ) }
		</select>
	);
}

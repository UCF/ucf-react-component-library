/**
 * The Rich Text for Puck: edited on the canvas. Its fields and defaults are its props
 * (props.ts). `withRichTextMenu()` adds the Badge and our other marks to its menus.
 */
import RichText from '../../RichText.tsx';
import { puckFields } from '@/core/hosts/puck/props-to-fields';
import { richtextMenus } from '@/core/hosts/puck/richtext-field';
// WHY a type from core/: the one copy of Puck's config shape. Types only; erased at build.
import type {
	PuckComponentConfig,
	PuckRichtextField,
	PuckRichTextMenu,
} from '@/core/hosts/puck/types';
import { defaultsIn } from '@/core/hosts/read-props';
import { PROPS, type RichTextEditableProps } from '../../props.ts';

const config: PuckComponentConfig< RichTextEditableProps > = {
	label: 'Rich Text',
	fields: puckFields( PROPS ),
	defaultProps: defaultsIn( PROPS, 'puck' ),
	// UPSTREAM: Puck hands `render` the stored HTML already rendered, as a React element.
	// FIX: only the primitive's own props; Puck's `id`, `puck` and `editMode` would reach the
	// markup.
	render: ( { content } ) => <RichText content={ content } />,
};

export default config;

/**
 * The Rich Text with our menus: Bold, Italic and the Badge, built from Puck's own.
 * WHY the site passes `RichTextMenu`: the library doesn't import Puck at runtime.
 *
 * @param Menu `RichTextMenu` from `@puckeditor/core`.
 */
export function withRichTextMenu(
	Menu: PuckRichTextMenu
): PuckComponentConfig< RichTextEditableProps > {
	return {
		...config,
		fields: {
			...config.fields,
			content: {
				...( config.fields.content as PuckRichtextField ),
				...richtextMenus( Menu ),
			},
		},
	};
}

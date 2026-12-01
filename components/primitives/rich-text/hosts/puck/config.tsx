/**
 * The Rich Text for Puck: edited on the canvas, with our marks in its menus. Its fields and
 * defaults are its props (props.ts).
 */
import RichText from '../../RichText.tsx';
import { puckFields } from '@/core/hosts/puck/props-to-fields';
// WHY a type from core/: the one copy of Puck's config shape. Types only; erased at build.
import type { PuckComponentConfig } from '@/core/hosts/puck/types';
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

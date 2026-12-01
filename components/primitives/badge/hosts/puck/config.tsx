/**
 * The Badge for Puck, placed on its own. Its fields and defaults are its props (props.ts).
 */
import Badge from '../../Badge.tsx';
import { puckFields } from '@/core/hosts/puck/props-to-fields';
// WHY a type from core/: the one copy of Puck's config shape. Types only; erased at build.
import type { PuckComponentConfig } from '@/core/hosts/puck/types';
import { defaultsIn } from '@/core/hosts/read-props';
import { PROPS, type BadgeEditableProps } from '../../props.ts';

const config: PuckComponentConfig< BadgeEditableProps > = {
	label: 'Badge',
	fields: puckFields( PROPS ),
	defaultProps: defaultsIn( PROPS, 'puck' ),
	// FIX: only the primitive's own props; Puck's `id`, `puck` and `editMode` would
	// reach the markup.
	render: ( { content, tone } ) => (
		<Badge content={ content } tone={ tone } />
	),
};

export default config;

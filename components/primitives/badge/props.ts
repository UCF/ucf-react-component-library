/**
 * The Badge's props, in the order Puck shows them. Its Puck fields, its story controls and their
 * defaults are built from these (core/hosts/prop-definitions.ts says how).
 *
 * SPEC: the block theme's Badge format, one tone per format (its src/js/editor/badge-format.js).
 */
import type { PropDefinitions, PropsOf } from '@/core/hosts/prop-definitions';

export const PROPS = {
	/** What it says. Shown uppercase. */
	content: {
		type: 'text',
		label: 'Text',
		panel: 'Badge',
		default: 'New',
	},
	/**
	 * The fill and text color.
	 * SYNC: the theme's `tones` in badge-format.js and `$badge-tones` in _badge.scss.
	 */
	tone: {
		type: 'choice',
		label: 'Tone',
		panel: 'Badge',
		control: 'select',
		options: [
			{ value: 'default', label: 'Default' },
			{ value: 'gold', label: 'Gold' },
			{ value: 'blue', label: 'Blue' },
			{ value: 'success', label: 'Success' },
			{ value: 'danger', label: 'Danger' },
			{ value: 'dark', label: 'Dark' },
			{ value: 'inverse', label: 'Inverse' },
		],
		default: 'default',
	},
} as const satisfies PropDefinitions;

/** The props above, typed. */
export type BadgeEditableProps = PropsOf< typeof PROPS >;

/** One of the tones above. */
export type BadgeTone = BadgeEditableProps[ 'tone' ];

/**
 * The Column's props. A Column is a track of its Columns; the Columns decides how wide.
 */
import type { PropDefinitions, PropsOf } from '@/core/hosts/prop-definitions';

export const PROPS = {
	/**
	 * How its blocks sit: one under another, or side by side as wide as their content, wrapping
	 * when there is no room (two buttons). Named as core Group's Stack and Row.
	 */
	direction: {
		type: 'choice',
		label: 'Direction',
		panel: 'Column',
		control: 'radio',
		options: [
			{ value: 'stack', label: 'Stack' },
			{ value: 'row', label: 'Row' },
		],
		default: 'stack',
	},
	/**
	 * Where its blocks sit across the column. Space between spreads a Row to both edges; a Stack
	 * has no space to spread, so it treats it as Left. Named as core Group's.
	 */
	justify: {
		type: 'choice',
		label: 'Justification',
		panel: 'Column',
		control: 'radio',
		options: [
			{ value: 'left', label: 'Left' },
			{ value: 'center', label: 'Center' },
			{ value: 'right', label: 'Right' },
			{ value: 'space-between', label: 'Space between' },
		],
		default: 'left',
	},
	/** The space between its blocks, from the spacing tokens. Regular is the Section's. */
	gap: {
		type: 'choice',
		label: 'Gap',
		panel: 'Column',
		control: 'radio',
		options: [
			{ value: 'tight', label: 'Tight' },
			{ value: 'regular', label: 'Regular' },
			{ value: 'wide', label: 'Wide' },
		],
		default: 'regular',
	},
} as const satisfies PropDefinitions;

/** The props above, typed: `direction` is `'stack' | 'row'`, and so on. */
export type ColumnEditableProps = PropsOf< typeof PROPS >;

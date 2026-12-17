/**
 * The Columns's props, in the order editors see them.
 *
 * SPEC: P1's Columns (distribution, gap, valign), so a layout moves between P1 and here unchanged.
 * Beyond P1: `1:auto` and `bottom`, for a main side with an aside (a call to action's buttons),
 * and `order`.
 * WHY not core Columns' names (a width per column, verticalAlignment): a Columns is laid out on a
 * 12-column grid with five named distributions and `1:auto`, not free widths, so every page lines
 * up. In WordPress, editors place core Columns, which the theme styles (docs/architecture.md,
 * "Primitives").
 */
import type { PropDefinitions, PropsOf } from '@/core/hosts/prop-definitions';

export const PROPS = {
	/**
	 * How the columns share the width, on a 12-column grid: halves (6 + 6), two-thirds and a
	 * third (8 + 4, either way round), thirds (4 + 4 + 4) or quarters (3 + 3 + 3 + 3). More
	 * columns than it names start a new row, in the same pattern. `1:auto` is off the grid: the
	 * second column is as wide as its content, up to half, and the first takes the rest.
	 */
	distribution: {
		type: 'choice',
		label: 'Columns',
		panel: 'Columns',
		control: 'select',
		options: [
			{ value: '1:1', label: 'Two, even' },
			{ value: '2:1', label: 'Two, left wider' },
			{ value: '1:2', label: 'Two, right wider' },
			{ value: '1:1:1', label: 'Three' },
			{ value: '1:1:1:1', label: 'Four' },
			{ value: '1:auto', label: 'Two, right fits its content' },
		],
		default: '1:1',
	},
	/** The space between columns, from the spacing tokens. */
	gap: {
		type: 'choice',
		label: 'Gap',
		panel: 'Columns',
		control: 'radio',
		options: [
			{ value: 'tight', label: 'Tight' },
			{ value: 'regular', label: 'Regular' },
			{ value: 'wide', label: 'Wide' },
		],
		default: 'regular',
	},
	/** How columns of different heights line up. */
	valign: {
		type: 'choice',
		label: 'Vertical alignment',
		panel: 'Columns',
		control: 'radio',
		options: [
			{ value: 'top', label: 'Top' },
			{ value: 'center', label: 'Center' },
			{ value: 'stretch', label: 'Stretch' },
			{ value: 'bottom', label: 'Bottom' },
		],
		default: 'top',
	},
	/**
	 * Reversed swaps the columns' sides while they are side by side (an image on the left of
	 * every other band); stacked, they keep the order they were placed in.
	 * WHY no reverse when stacked: the page's code keeps its order, so a screen reader, the
	 * outline and a narrow screen all read the columns as placed.
	 */
	order: {
		type: 'choice',
		label: 'Order',
		panel: 'Columns',
		control: 'radio',
		options: [
			{ value: 'forward', label: 'As placed' },
			{ value: 'reverse', label: 'Reversed' },
		],
		default: 'forward',
	},
} as const satisfies PropDefinitions;

/** The props above, typed: `distribution` is `'1:1' | '2:1' | …`, and so on. */
export type ColumnsEditableProps = PropsOf< typeof PROPS >;

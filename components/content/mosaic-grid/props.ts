/**
 * The Mosaic Grid's editable properties.
 * SYNC: block.json attributes and integration parity tests.
 */
import type { PropDefinitions, PropsOf } from '@/core/hosts/prop-definitions';

import { COMPOSITIONS } from '@/core/design/compositions';

export const PROPS = {
	columns: {
		type: 'choice',
		label: 'Desktop Columns',
		panel: 'Mosaic Grid',
		control: 'radio',
		options: [
			{ value: '3', label: '3 Columns' },
			{ value: '4', label: '4 Columns' },
			{ value: '5', label: '5 Columns' },
		],
		default: '4',
	},

	layout: {
		type: 'choice',
		label: 'Layout Strategy',
		panel: 'Mosaic Grid',
		control: 'radio',
		options: [
			{ value: 'balanced', label: 'Balanced Row' },
			{ value: 'last', label: 'Last Tile Expands' },
			{ value: 'adaptive', label: 'Adaptive Columns' },
		],
		default: 'balanced',
	},

	gap: {
		type: 'choice',
		label: 'Tile Spacing',
		panel: 'Mosaic Grid',
		control: 'radio',
		options: [
			{ value: 'none', label: 'None' },
			{ value: 'small', label: 'Small' },
			{ value: 'medium', label: 'Medium' },
			{ value: 'large', label: 'Large' },
		],
		default: 'none',
	},

	imageEffect: {
		type: 'choice',
		label: 'Image Effect',
		panel: 'Appearance',
		control: 'radio',
		options: [
			{ value: 'grayscale-hover', label: 'Grayscale to Color' },
			{ value: 'color', label: 'Full Color' },
			{ value: 'grayscale', label: 'Always Grayscale' },
		],
		default: 'grayscale-hover',
	},

	imageOverlay: {
		type: 'choice',
		label: 'Image Overlay',
		panel: 'Appearance',
		control: 'radio',
		options: [
			{ value: 'always', label: 'Always Visible' },
			{ value: 'hover', label: 'Hover / Focus' },
			{ value: 'none', label: 'Hidden' },
		],
		default: 'always',
	},

	composition: {
		type: 'choice',
		label: 'Panel Composition',
		panel: 'Appearance',
		control: 'select',
		options: COMPOSITIONS,
		default: 'gold',
	},
} as const satisfies PropDefinitions;

export type MosaicGridEditableProps = PropsOf< typeof PROPS >;

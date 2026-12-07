/**
 * The Mosaic Grid's presets: its designs, each a mix of props and parts. WordPress shows each as
 * a variation, Puck in its Design picker.
 */
import type { Part } from './parts.ts';
import type { MosaicGridEditableProps } from '../props.ts';
import { findPreset } from '@/core/frame/read-parts';
import type { Preset as PresetOf } from '@/core/frame/types';

export type Preset = PresetOf< MosaicGridEditableProps, Part >;

// WHY `as const`: the names and parts stay exact, so `preset` and `content` are typed.
export const PRESETS = [
	{
		name: 'standard',
		title: 'Mosaic Grid: Standard',
		description: 'A title and a sentence.',
		wpIcon: 'postFeaturedImage',
		props: {},
		parts: [
			{ part: 'title', level: 2, text: 'A title for the Mosaic Grid' },
			{ part: 'text', text: 'One or two sentences.' },
		],
	},
] as const satisfies readonly Preset[];

// A preset by its name.
export const presetNamed = ( name: string ): Preset =>
	findPreset( PRESETS, name );

/** What a new Mosaic Grid starts with: a start, not a lock. */
export const DEFAULT_PRESET: Preset = presetNamed( 'standard' );

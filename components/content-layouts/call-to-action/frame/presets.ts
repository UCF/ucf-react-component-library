/**
 * The Call to Action's presets: none yet, so no Design picker or variations. A new one starts
 * with DEFAULT_PRESET: its text in one Column, its buttons beside it in a Row, stacked on a
 * narrow screen. SPEC: the block theme's call-to-action pattern.
 */
import type { Part } from './parts.ts';
import type { CallToActionEditableProps } from '../props.ts';
import type { Preset as PresetOf } from '@/core/frame/types';

export type Preset = PresetOf< CallToActionEditableProps, Part >;

export const PRESETS = [] as const satisfies readonly Preset[];

/** What a new Call to Action starts with: a start, not a lock. Not a variation: it's the block. */
export const DEFAULT_PRESET: Preset = {
	name: 'call-to-action',
	title: 'Call to Action',
	description: 'Its text beside its buttons.',
	wpIcon: 'button',
	props: {},
	parts: [
		{
			block: 'Columns',
			props: { distribution: '1:auto', valign: 'center' },
			children: [
				{
					block: 'Column',
					children: [
						{
							part: 'heading',
							text: 'Ready when you are',
							level: 2,
						},
						{
							part: 'body',
							text: 'One sentence that says what happens next.',
						},
					],
				},
				{
					block: 'Column',
					props: { direction: 'row' },
					children: [
						{
							part: 'primaryButton',
							text: 'Start your application',
							url: '#',
						},
						{
							part: 'secondaryButton',
							text: 'Request information',
							url: '#',
							outline: true,
						},
					],
				},
			],
		},
	],
};

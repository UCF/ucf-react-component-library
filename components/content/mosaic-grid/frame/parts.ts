/**
 * The Mosaic Grid's parts: what goes inside it, each with its kind and the class that styles it.
 * SYNC: style.css styles every class here; tests/MosaicGrid.test.tsx checks.
 */
import type { PartDefinitions, PartOf } from '@/core/frame/types';

export const PARTS = {
	/** The title. */
	title: { kind: 'heading', className: 'ucf-c-mosaic-grid__title' },
	/** One or two sentences. */
	text: { kind: 'text', className: 'ucf-c-mosaic-grid__text' },
} as const satisfies PartDefinitions;

/** A part in a preset: `{ part: 'title', level: 2, text: 'A title' }`. */
export type Part = PartOf< typeof PARTS >;

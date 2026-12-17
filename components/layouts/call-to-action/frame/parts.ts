/**
 * The Call to Action's parts: what goes inside it, each with its kind.
 * WHY no classes: its look is its Columns and the primitives' own; no part has one of its own.
 */
import type { PartDefinitions, PartOf } from '@/core/frame/types';

export const PARTS = {
	/** What the band asks, an h2. */
	heading: { kind: 'heading' },
	/** One sentence on what happens next. */
	body: { kind: 'text' },
	/** The action the page exists for. */
	primaryButton: { kind: 'button' },
	/** A second, lesser action beside it: an outline button. */
	secondaryButton: { kind: 'button' },
} as const satisfies PartDefinitions;

/** A part in a preset: `{ part: 'heading', level: 2, text }`. */
export type Part = PartOf< typeof PARTS >;

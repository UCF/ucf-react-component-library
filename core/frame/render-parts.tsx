/**
 * Step 5 · content · parts → React elements, for React sites and frame().
 *
 * For a site that places them itself: `<Card { ...pathway.props }>{ presetContent( CARD_PARTS,
 * pathway ) }</Card>`.
 * WHY no CSS imports: a site loads ucf.css once; Next refuses CSS imported from a package.
 */

import type { ReactElement } from 'react';

import Button from '@/components/primitives/button/Button';
// WHY safe in a cycle (Columns and Column are built with frame()): both are read only on render.
import Column from '@/components/primitives/column/Column';
import Columns from '@/components/primitives/columns/Columns';
import Heading from '@/components/primitives/heading/Heading';
import Image from '@/components/primitives/image/Image';
import Paragraph from '@/components/primitives/paragraph/Paragraph';
import { resolveParts, unhandledPart } from './read-parts.ts';
import type {
	AnyNodeOf,
	NodeOf,
	PartDefinitions,
	PartOf,
	ResolvedPart,
} from './types.ts';

export { findPreset } from './read-parts.ts';

// ── Rendering parts ────────────────────────────────────────────────────────────────────────────

/** How to fill parts that carry no content of their own. */
export type PartOptions = {
	/** The image an image part shows: a preset names the shape, not a photo. */
	imageUrl?: string;
};

/**
 * A tree as primitives: each part, and the Columns around them.
 *
 * @param nodes            A tree, from resolveParts().
 * @param options          How to fill its parts.
 * @param options.imageUrl The image an image part shows.
 */
export function renderParts(
	nodes: readonly AnyNodeOf< ResolvedPart >[],
	options: PartOptions = {}
): ReactElement[] {
	const { imageUrl = '' } = options;
	return nodes.map( ( part, index ) => {
		if ( 'block' in part ) {
			const Container = part.block === 'Columns' ? Columns : Column;
			return (
				<Container key={ index } { ...part.props }>
					{ renderParts( part.children, options ) }
				</Container>
			);
		}
		// The part's class, when its look has one.
		const className = part.className || undefined;
		switch ( part.kind ) {
			case 'image':
				return (
					<Image
						key={ index }
						url={ part.url ?? imageUrl }
						alt={ part.alt ?? '' }
						aspectRatio={ part.aspectRatio }
						className={ className }
					/>
				);
			case 'heading':
				return (
					<Heading
						key={ index }
						content={ part.text }
						level={ part.level }
						className={ className }
					/>
				);
			case 'text':
				return (
					<Paragraph
						key={ index }
						content={ part.text }
						className={ className }
					/>
				);
			case 'link':
				return (
					<Button
						key={ index }
						text={ part.text }
						url={ part.url }
						variant="text"
						className={ className }
					/>
				);
			case 'button':
				return (
					<Button
						key={ index }
						text={ part.text }
						url={ part.url }
						variant={ part.outline ? 'outline' : undefined }
						className={ className }
					/>
				);
			default:
				return unhandledPart( part );
		}
	} );
}

// ── A preset's parts ───────────────────────────────────────────────────────────────────────────

/**
 * A preset's parts, ready to place inside its component.
 *
 * @param partDefinitions The component's PARTS (`CARD_PARTS`).
 * @param preset          One of its presets (`CARD_PRESETS`), or anything with parts.
 * @param preset.parts    Its parts, in order.
 * @param options         How to fill them.
 */
export function presetContent< Parts extends PartDefinitions >(
	partDefinitions: Parts,
	preset: { parts: readonly NodeOf< PartOf< Parts > >[] },
	options?: PartOptions
): ReactElement[] {
	return renderParts(
		resolveParts( partDefinitions, preset.parts ),
		options
	);
}

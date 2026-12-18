/**
 * The Card: its props with a control for each (props.ts), each preset (presets.ts) alone and, where
 * the pages set them in rows, as a row, and what its stories measure that axe can't. A new
 * preset gets a story here.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { expect } from 'storybook/test';

import Button from '@/components/primitives/button/Button';
import Heading from '@/components/primitives/heading/Heading';
import Paragraph from '@/components/primitives/paragraph/Paragraph';
import { resolveParts } from '@/core/frame/read-parts';
import { defaultsIn } from '@/core/hosts/read-props';
import { contrast, over } from '@/core/hosts/storybook/contrast';
import { renderParts } from '@/core/hosts/storybook/parts-to-samples';
import { argTypesOf } from '@/core/hosts/storybook/props-to-controls';
import { PLACEHOLDER_IMAGE } from '../../../../../.storybook/placeholder.ts';
import Card from '../../Card.tsx';
import { PARTS } from '../../frame/parts.ts';
import { presetNamed } from '../../frame/presets.ts';
import { PROPS } from '../../props.ts';
import '../../style.css';

const meta = {
	// SYNC: the group names and tags are explained in .storybook/preview.ts.
	title: 'Content Units (SSR)/Card',
	tags: [ 'ssr' ],
	component: Card,
	// WHY the defaults: what a new Card starts with in WordPress and Puck.
	args: defaultsIn( PROPS, 'puck' ),
	argTypes: argTypesOf( PROPS ),
	// WHY a width: a card sits in a grid column. A story that needs more sets `cardWidth`.
	decorators: [
		( StoryComponent, { parameters } ) => (
			<div style={ { maxWidth: parameters.cardWidth ?? '22rem' } }>
				<StoryComponent />
			</div>
		),
	],
	// Content no preset holds, to show the frame takes anything: a list and two buttons.
	render: ( args ) => (
		<Card { ...args }>
			<Heading
				content="Visit campus"
				level={ 3 }
				className={ PARTS.title.className }
			/>
			<Paragraph content="Tours run every weekday at 10 a.m. and 2 p.m." />
			<ul>
				<li>Ninety minutes, on foot</li>
				<li>Led by a current student</li>
			</ul>
			<div style={ { display: 'flex', flexWrap: 'wrap', gap: '1rem' } }>
				<Button text="Book a tour" url="#" />
				<Button text="Virtual tour" url="#" variant="text" />
			</div>
		</Card>
	),
} satisfies Meta< typeof Card >;

export default meta;

type Story = StoryObj< typeof meta >;

/**
 * A preset as a story: its props over the defaults, as in WordPress and Puck, its parts, and
 * the sample image when it has a background.
 *
 * @param name A preset's name in presets.ts.
 */
function preset( name: string ): Story {
	const { props, background, parts } = presetNamed( name );
	return {
		args: {
			...defaultsIn( PROPS, 'puck' ),
			...props,
			imageSrc: background ? PLACEHOLDER_IMAGE : '',
		},
		render: ( args ) => (
			<Card { ...args }>
				{ renderParts( resolveParts( PARTS, parts ) ) }
			</Card>
		),
	};
}

/**
 * Several cards side by side, as the UCF pages set them.
 *
 * @param props          The cards.
 * @param props.children The cards.
 * @param props.min      The narrowest a card gets before the row wraps, in rem.
 */
function Row( { children, min = 16 }: { children: ReactNode; min?: number } ) {
	return (
		<div
			style={ {
				display: 'grid',
				gap: '1.5rem',
				gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${ min }rem), 1fr))`,
			} }
		>
			{ children }
		</div>
	);
}

/**
 * The same preset several times in a row.
 *
 * @param name    A preset's name in presets.ts.
 * @param columns How many cards, and so how many to a row on a wide screen.
 */
function grid( name: string, columns: number ): Story {
	const single = preset( name );
	return {
		...single,
		render: ( args, context ) => (
			<Row min={ columns > 3 ? 12 : 16 }>
				{ Array.from( { length: columns }, ( _, index ) => (
					<div key={ index }>
						{ single.render?.( args, context ) }
					</div>
				) ) }
			</Row>
		),
		parameters: { cardWidth: 'none' },
	};
}

/** The defaults, holding content none of the presets has: a list and two actions. */
export const Default: Story = {};

/** Story card: image, category and date, sans title, a sentence. */
export const StoryCard: Story = preset( 'story' );

/** Next step card: boxed title, a sentence, one button. */
export const NextStep: Story = preset( 'next-step' );

/** Audience tile: a square on Bold Gold, the photo under a tint, centered. */
export const Audience: Story = preset( 'audience' );

/** Three audience tiles in a row, as the admissions page sets them. */
export const AudienceGrid: Story = grid( 'audience', 3 );

/** Pathway card: Dark, an eyebrow, a display title, a sentence and an arrow link. */
export const Pathway: Story = preset( 'pathway' );

/** Four pathway cards in a row: "Which of these are you?" */
export const PathwayGrid: Story = grid( 'pathway', 4 );

/** Media tile: a photo under a gradient, a tag pinned to the corner, a caption at the bottom. */
export const Media: Story = preset( 'media' );

/** Four media tiles in a row, as the campus strip sets them. */
export const MediaGrid: Story = grid( 'media', 4 );

/** Under a heavy top rule. */
export const Ruled: Story = { args: { variant: 'ruled' } };

/**
 * A caption over a photo, at each position, on whatever section the story sits on.
 *
 * A11Y: axe can't measure text over an image, so this does. Whatever the photo, the text must
 * clear 4.5:1 (WCAG 1.4.3): each line of text, over the ground the card gives it, laid over
 * pure black and over pure white, the two photos furthest apart. FIX: a black gradient, clear
 * at the top, left text placed at the top on bare photo, and dark text from a light section on
 * black.
 */
export const CaptionOverPhoto: Story = {
	args: {
		imageSrc: PLACEHOLDER_IMAGE,
		overlay: 'gradient',
		aspectRatio: '4/3',
	},
	parameters: { cardWidth: 'none' },
	render: ( args ) => (
		<Row>
			{ ( [ 'top', 'center', 'bottom' ] as const ).map( ( position ) => (
				<Card key={ position } { ...args } contentPosition={ position }>
					<Paragraph
						content="Engineering"
						className={ PARTS.eyebrow.className }
					/>
					<Heading
						content="A caption long enough to wrap onto a third line on a narrow tile"
						level={ 3 }
						className={ PARTS.title.className }
					/>
					<Paragraph
						content="A materials pour. You do it, nobody demonstrates it at you."
						className={ PARTS.description.className }
					/>
				</Card>
			) ) }
		</Row>
	),
	play: async ( { canvasElement } ) => {
		const failures: string[] = [];
		for ( const content of canvasElement.querySelectorAll< HTMLElement >(
			'.ucf-c-card__content'
		) ) {
			const ground = getComputedStyle( content ).backgroundColor;
			for ( const text of content.querySelectorAll< HTMLElement >(
				'*'
			) ) {
				const own = [ ...text.childNodes ].some(
					( node ) =>
						node.nodeType === Node.TEXT_NODE &&
						node.textContent?.trim()
				);
				if ( ! own ) {
					continue;
				}
				const color = getComputedStyle( text ).color;
				for ( const photo of [ 'black', 'white' ] ) {
					const behind = over( ground, photo );
					const ratio = contrast( over( color, photo ), behind );
					if ( ratio < 4.5 ) {
						failures.push(
							`${ text.className } at ${
								content
									.closest( '[data-position]' )
									?.getAttribute( 'data-position' ) ?? 'top'
							} over a ${ photo } photo: ${ ratio.toFixed( 2 ) }:1`
						);
					}
				}
			}
		}
		await expect( failures ).toEqual( [] );
	},
};

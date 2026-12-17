/**
 * The Call to Action: the one gold band on a page, asking for the action the page exists for.
 * Why it's built this way: docs/architecture.md, "Built with frame()".
 * WHY the Section's markup: it is a band, with the Section's composition, width and spacing; its
 * own class marks which band it is.
 * SYNC: WordPress stores this markup in every post that uses the block.
 */
import Section from '@/components/page-structure/section/Section';
import { frame } from '@/core/frame/frame';
import type { FrameProps, OwnProps, PresetProps } from '@/core/frame/types';
import { PARTS } from './frame/parts.ts';
import { DEFAULT_PRESET, PRESETS } from './frame/presets.ts';
import { PROPS } from './props.ts';

/** Everything the Call to Action takes: its props, `preset`, `content`, and a site's HTML attributes. */
export type CallToActionProps = OwnProps< typeof PROPS > &
	PresetProps< typeof PARTS, typeof PRESETS >;

function CallToActionMarkup( {
	composition = PROPS.composition.default,
	children,
	className,
	area,
	...props
}: FrameProps< typeof PROPS > ) {
	return (
		<Section
			{ ...props }
			composition={ composition }
			className={ [ className, 'ucf-c-call-to-action' ]
				.filter( Boolean )
				.join( ' ' ) }
		>
			{ area(
				'content',
				{ className: 'ucf-c-call-to-action__content' },
				children
			) }
		</Section>
	);
}

/**
 * A gold band asking for one action, its text beside its buttons:
 *
 *   <CallToAction>…</CallToAction>
 *
 * Its props, parts and starting tree: props.ts, parts.ts, presets.ts.
 */
const CallToAction = frame( CallToActionMarkup, {
	// Who it is
	slug: 'call-to-action',
	title: 'Call to Action', // SYNC: block.json's title
	kind: 'content',

	// What it takes
	props: PROPS,
	parts: PARTS,
	presets: PRESETS,
	defaultPreset: DEFAULT_PRESET,

	// WordPress only
	wpIcon: 'button',
} );

export default CallToAction;

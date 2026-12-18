/**
 * The Call to Action: asks for the action the page exists for, its text beside its buttons.
 * Why it's built this way: docs/architecture.md, "Built with frame()".
 * WHY no band of its own: it is placed in a Section, usually the page's one gold band, and
 * takes its colors from the Section's roles like any content component.
 * SYNC: WordPress stores this markup in every post that uses the block.
 */
import { frame } from '@/core/frame/frame';
import type { FrameProps, OwnProps, PresetProps } from '@/core/frame/types';
import { PARTS } from './frame/parts.ts';
import { DEFAULT_PRESET, PRESETS } from './frame/presets.ts';
import { PROPS } from './props.ts';

/** Everything the Call to Action takes: its props, `preset`, `content`, and a site's HTML attributes. */
export type CallToActionProps = OwnProps< typeof PROPS > &
	PresetProps< typeof PARTS, typeof PRESETS >;

function CallToActionMarkup( {
	children,
	className,
	area,
	...props
}: FrameProps< typeof PROPS > ) {
	return (
		<div
			{ ...props }
			className={ [ className, 'ucf-c', 'ucf-c-call-to-action' ]
				.filter( Boolean )
				.join( ' ' ) }
		>
			{ area(
				'content',
				{ className: 'ucf-c-call-to-action__content' },
				children
			) }
		</div>
	);
}

/**
 * One action asked for, its text beside its buttons, placed in a Section:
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

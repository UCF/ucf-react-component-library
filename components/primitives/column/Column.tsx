/**
 * The Column: one track of a Columns, holding anything. Why it's built this way:
 * docs/architecture.md, "Built with frame()", and Columns.tsx.
 */
import { frame } from '@/core/frame/frame';
import type { FrameProps, OwnProps, PresetProps } from '@/core/frame/types';
import { PARTS } from './frame/parts.ts';
import { DEFAULT_PRESET, PRESETS } from './frame/presets.ts';
import { PROPS } from './props.ts';

/** Everything the Column takes: its props, its children, and a site's HTML attributes. */
export type ColumnProps = OwnProps< typeof PROPS > &
	PresetProps< typeof PARTS, typeof PRESETS >;

function ColumnMarkup( {
	direction = PROPS.direction.default,
	justify = PROPS.justify.default,
	gap = PROPS.gap.default,
	children,
	className,
	area,
	...props
}: FrameProps< typeof PROPS > ) {
	return (
		<div
			{ ...props }
			className={ [ className, 'ucf-c-column' ]
				.filter( Boolean )
				.join( ' ' ) }
			// WHY only when not the default: the base rules are the default.
			data-direction={
				direction === PROPS.direction.default ? undefined : direction
			}
			data-justify={
				justify === PROPS.justify.default ? undefined : justify
			}
			data-gap={ gap === PROPS.gap.default ? undefined : gap }
		>
			{ area(
				'content',
				{ className: 'ucf-c-column__content' },
				children
			) }
		</div>
	);
}

/**
 * One column of a Columns; anything goes inside:
 *
 *   <Column><h3>…</h3><p>…</p></Column>
 */
const Column = frame( ColumnMarkup, {
	// Who it is
	slug: 'column',
	title: 'Column',
	kind: 'primitive',

	// What it takes
	props: PROPS,
	parts: PARTS,
	presets: PRESETS,
	defaultPreset: DEFAULT_PRESET,

	// WordPress only: none. It has no block; WordPress editors place core Column.
	wpIcon: 'column',
} );

export default Column;

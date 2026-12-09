/**
 * The Mosaic Grid. Why it's built this way: docs/architecture.md, "Built with frame()".
 * SYNC: WordPress stores this markup in every post that uses the block.
 */
import { frame } from '@/core/frame/frame';
import type { FrameProps, OwnProps, PresetProps } from '@/core/frame/types';
import { PARTS } from './frame/parts.ts';
import { DEFAULT_PRESET, PRESETS } from './frame/presets.ts';
import { PROPS } from './props.ts';
import { layoutChildren } from './layout-children.tsx';

/** Everything the Mosaic Grid takes: its props, `preset`, `content`, and a site's HTML attributes. */
export type MosaicGridProps = OwnProps< typeof PROPS > &
	PresetProps< typeof PARTS, typeof PRESETS >;

function MosaicGridMarkup( {
	columns = PROPS.columns.default,
	layout = PROPS.layout.default,
	gap = PROPS.gap.default,
	composition = PROPS.composition.default,
	imageEffect = PROPS.imageEffect.default,
	imageOverlay = PROPS.imageOverlay.default,
	children,
	className,
	area,
	...props
}: FrameProps< typeof PROPS > ) {
	return (
		<div
			{ ...props }
			className={ [
				className,
				'ucf-c',
				'ucf-c-mosaic-grid',
				`ucf-composition-${ composition }`,
			]
				.filter( Boolean )
				.join( ' ' ) }
			data-columns={ columns }
			data-layout={ layout }
			data-gap={ gap }
			data-image-effect={ imageEffect }
			data-image-overlay={ imageOverlay }
		>
			{ area(
				'content',
				{ className: 'ucf-c-mosaic-grid__content' },
				area.hosted( 'content' )
					? children
					: layoutChildren( children, Number( columns ), layout )
			) }
		</div>
	);
}

/**
 * The Mosaic Grid. Start from a preset and fill its parts, or pass any children:
 *
 *   <MosaicGrid preset="standard" content={ { title: 'A title' } } />
 *
 * Its props, presets and parts: props.ts, presets.ts, parts.ts.
 */
const MosaicGrid = frame( MosaicGridMarkup, {
	// Who it is
	slug: 'mosaic-grid',
	title: 'Mosaic Grid', // SYNC: block.json's title
	kind: 'content',

	// What it takes
	props: PROPS,
	parts: PARTS,
	presets: PRESETS,
	defaultPreset: DEFAULT_PRESET,

	// WordPress only
	wpIcon: 'postFeaturedImage',
} );

export default MosaicGrid;

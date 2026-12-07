/**
 * `@ucf/components/mosaic-grid`. SYNC: docs/architecture.md, "What a component exports".
 */
export { default as MosaicGrid, type MosaicGridProps } from './MosaicGrid.tsx';

// Its pieces, for a site that builds its own

export { PARTS as MOSAIC_GRID_PARTS } from './frame/parts.ts';
export { PRESETS as MOSAIC_GRID_PRESETS } from './frame/presets.ts';

export {
	MosaicGridImage,
	MosaicGridIntro,
	MosaicGridCTA,
	type MosaicGridImageProps,
	type MosaicGridIntroProps,
	type MosaicGridCTAProps,
} from './MosaicGridTiles.tsx';

import { Children, cloneElement, isValidElement } from 'react';
import type { ReactNode, ReactElement } from 'react';
import {
	MosaicGridImage,
	MosaicGridIntro,
	MosaicGridCTA,
} from './MosaicGridTiles.tsx';
import { calculateSpans, type LayoutStrategy } from './layout.ts';

export type LayoutSpans = { desktop: number; tablet: number };

/**
 * Only direct MosaicGrid tiles participate; arbitrary host content stays untouched.
 * @param children
 * @param columns
 * @param layout
 */
export function layoutChildren(
	children: ReactNode,
	columns: number,
	layout: LayoutStrategy
): ReactNode {
	const tiles = Children.toArray( children );
	const isTile = (
		child: ReactNode
	): child is ReactElement< {
		tileWidth?: 'standard' | 'double';
		layoutSpans?: LayoutSpans;
	} > =>
		isValidElement< {
			tileWidth?: 'standard' | 'double';
			layoutSpans?: LayoutSpans;
		} >( child ) &&
		( child.type === MosaicGridImage ||
			child.type === MosaicGridIntro ||
			child.type === MosaicGridCTA );
	if ( ! tiles.every( isTile ) ) {
		return children;
	}
	const widths = tiles.map( ( tile ) =>
		( tile.props.tileWidth ??
			( tile.type === MosaicGridIntro ? 'double' : 'standard' ) ) ===
		'double'
			? 2
			: 1
	);
	const desktop = calculateSpans( widths, columns, layout );
	const tablet = calculateSpans( widths, 2, layout );
	return tiles.map( ( tile, index ) =>
		cloneElement( tile, {
			layoutSpans: {
				desktop: desktop[ index ]!,
				tablet: tablet[ index ]!,
			},
		} )
	);
}

export type LayoutStrategy = 'balanced' | 'last' | 'adaptive';

/**
 * Pack tiles in source order, then fill only the final row.
 * @param widths
 * @param columns
 * @param layout
 */
export function calculateSpans(
	widths: readonly number[],
	columns: number,
	layout: LayoutStrategy
): number[] {
	const spans = widths.map( ( width ) => Math.min( columns, width ) );
	let start = 0;
	let used = 0;
	for ( const [ index, span ] of spans.entries() ) {
		if ( used + span > columns ) {
			start = index;
			used = 0;
		}
		used += span;
	}
	const remaining = columns - used;
	const count = spans.length - start;
	if ( ! count || layout === 'adaptive' ) {
		return spans;
	}
	if ( layout === 'last' ) {
		spans[ spans.length - 1 ]! += remaining;
	} else {
		for ( let i = 0; i < count; i++ ) {
			spans[ start + i ]! +=
				Math.floor( remaining / count ) +
				( i < remaining % count ? 1 : 0 );
		}
	}
	return spans;
}

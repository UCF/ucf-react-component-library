import { describe, expect, it } from 'vitest';
import { calculateSpans } from '../layout.ts';

describe( 'MosaicGrid layout', () => {
	it( 'balances the final row', () => {
		expect( calculateSpans( [ 1, 1, 1, 1, 1, 1 ], 4, 'balanced' ) ).toEqual(
			[ 1, 1, 1, 1, 2, 2 ]
		);
	} );
	it( 'expands only the last tile', () => {
		expect( calculateSpans( [ 1, 1, 1, 1, 1, 1 ], 4, 'last' ) ).toEqual( [
			1, 1, 1, 1, 1, 3,
		] );
	} );
	it( 'preserves adaptive widths', () => {
		expect( calculateSpans( [ 2, 1, 2, 1 ], 4, 'adaptive' ) ).toEqual( [
			2, 1, 2, 1,
		] );
	} );
	it( 'preserves earlier gaps and double widths', () => {
		expect( calculateSpans( [ 2, 1, 2 ], 4, 'balanced' ) ).toEqual( [
			2, 1, 4,
		] );
	} );
	it( 'handles tablet, mobile, and empty content', () => {
		expect( calculateSpans( [ 2, 1 ], 2, 'last' ) ).toEqual( [ 2, 2 ] );
		expect( calculateSpans( [ 2, 1 ], 1, 'balanced' ) ).toEqual( [ 1, 1 ] );
		expect( calculateSpans( [], 5, 'balanced' ) ).toEqual( [] );
	} );
} );

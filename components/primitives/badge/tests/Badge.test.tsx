/**
 * The markup contract: WordPress's serializer and React DOM's give the same HTML, and it
 * matches the snapshot. The theme's Badge format saves this markup in posts, so a change here
 * is a change to every saved badge.
 */
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderToString } from '@wordpress/element';

import Badge, { badgeClass, type BadgeProps } from '../Badge.tsx';
import { PROPS } from '../props.ts';

// WHY written here, not the props' defaults: the defaults may change; the markup this checks
// must not.
const cases: Record< string, BadgeProps > = {
	default: { content: 'New' },
	gold: { content: 'New', tone: 'gold' },
	inverse: { content: 'Online', tone: 'inverse' },
};

describe( 'Badge', () => {
	for ( const [ name, props ] of Object.entries( cases ) ) {
		it( `renders the same in WordPress and React: ${ name }`, () => {
			const element = <Badge { ...props } />;
			const html = renderToStaticMarkup( element );

			expect( renderToString( element ) ).toBe( html );
			expect( html ).toMatchSnapshot();
		} );
	}

	// SYNC: the classes the theme's format saves (badge-format.js). Posts already hold these.
	it( 'saves the theme format’s class for every tone', () => {
		expect(
			PROPS.tone.options.map( ( { value } ) => badgeClass( value ) )
		).toEqual( [
			'badge',
			'badge-gold',
			'badge-blue',
			'badge-success',
			'badge-danger',
			'badge-dark',
			'badge-inverse',
		] );
	} );
} );

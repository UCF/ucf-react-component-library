/** CONTEXT: the Call to Action layout reaches React and Puck as the same tree. */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { PROPS as SECTION } from '@/components/page-structure/section/props';
import { renderLayout } from '../../render.tsx';
import { toPuckSlot } from '../../to-puck.ts';
import config from '../hosts/puck/config.tsx';
import { LAYOUT } from '../layout.ts';

describe( 'Call to Action', () => {
	it( 'renders a gold band with its text beside its buttons', () => {
		const html = renderToStaticMarkup( renderLayout( LAYOUT.tree ) );
		expect( html ).toContain( 'ucf-composition-gold' );
		expect( html ).toContain( 'data-distribution="1:auto"' );
		expect( html ).toContain( '>Ready when you are</h2>' );
		expect( html.match( /ucf-c-button/g ) ).toHaveLength( 2 );
	} );

	// SPEC: in Puck it is the Section, starting gold, with the same blocks nested in its slot.
	it( 'starts Puck’s Section with the same blocks, nested', () => {
		expect( config.label ).toBe( 'Call to Action' );
		expect( config.defaultProps.composition ).toBe( 'gold' );
		const [ columns ] = config.defaultProps.blocks as ReturnType<
			typeof toPuckSlot
		>;
		expect( columns ).toMatchObject( {
			type: 'Columns',
			props: { distribution: '1:auto', gap: 'regular' },
		} );
		const [ text, actions ] = columns!.props.blocks as ReturnType<
			typeof toPuckSlot
		>;
		expect(
			( text!.props.blocks as { type: string }[] ).map( ( b ) => b.type )
		).toEqual( [ 'Heading', 'Paragraph' ] );
		expect(
			( actions!.props.blocks as { type: string }[] ).map(
				( b ) => b.type
			)
		).toEqual( [ 'Button', 'Button' ] );
	} );

	// WHY: a prop a block doesn't have is silently dropped by every host.
	it( 'gives its Section only props the Section has', () => {
		for ( const key of Object.keys( LAYOUT.tree.props ) ) {
			expect( Object.keys( SECTION ) ).toContain( key );
		}
	} );
} );

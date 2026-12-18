// @vitest-environment happy-dom
/**
 * Step 7 · WordPress · content · every preset reaches WordPress whole, and uses only the
 * component's own props.
 *
 * Found by glob, so a component with presets is checked with no other change. Puck's side is
 * checked in puck.test.tsx.
 */
import { getBlockVariations } from '@wordpress/blocks';
import { describe, expect, it } from 'vitest';

import type { Preset as PresetOf, PartDefinitions } from '../../frame/types.ts';
import { SAMPLE as IMAGE_SAMPLE } from '@/components/primitives/image/props';
import { ICONS } from '../../hosts/wordpress/icons.ts';
import {
	toBlocks,
	type BlockTemplate,
} from '../../hosts/wordpress/parts-to-blocks.ts';
import { resolveParts } from '../../frame/read-parts.ts';
import type { PropDefinitions } from '../../hosts/prop-definitions.ts';
import { inHost } from '../../hosts/read-props.ts';

type Preset = PresetOf< Record< string, unknown >, unknown >;

// `../../../components/content/card/frame/presets.ts` → `card`.
const componentOf = ( file: string ) => file.split( '/' )[ 5 ] ?? file;

const byComponent = < T, >( modules: Record< string, T > ) =>
	Object.fromEntries(
		Object.entries( modules ).map( ( [ file, module ] ) => [
			componentOf( file ),
			module,
		] )
	);

const presetFiles = byComponent(
	import.meta.glob< { PRESETS: Preset[]; DEFAULT_PRESET: Preset } >(
		'../../../components/{content,page-structure,live,interactive}/*/frame/presets.ts',
		{ eager: true }
	)
);
// WHY eager: importing each block's index.tsx registers it, with its presets as variations.
import.meta.glob(
	'../../../components/{content,page-structure,live,interactive}/*/hosts/wp/index.tsx',
	{ eager: true }
);
const blockJsons = byComponent(
	import.meta.glob< { name: string; title: string } >(
		'../../../components/{content,page-structure,live,interactive}/*/hosts/wp/block.json',
		{ eager: true, import: 'default' }
	)
);
const partFiles = byComponent(
	import.meta.glob< PartDefinitions >(
		'../../../components/{content,page-structure,live,interactive}/*/frame/parts.ts',
		{ eager: true, import: 'PARTS' }
	)
);

type Block = { name: string; attributes?: object; innerBlocks?: Block[] };

/**
 * Every attribute an editor could publish without seeing it: text, an address, an image.
 *
 * @param blocks Blocks, with the blocks inside them.
 */
const written = ( blocks: Block[] = [] ): string[] =>
	blocks.flatMap( ( block ) => [
		...Object.keys( block.attributes ?? {} )
			.filter( ( key ) => [ 'content', 'text', 'url' ].includes( key ) )
			.map( ( key ) => `${ block.name } ${ key }` ),
		...written( block.innerBlocks ),
	] );

/**
 * A block template as blocks.
 *
 * @param template From toBlocks().
 */
const asBlocks = ( template: BlockTemplate ): Block[] =>
	template.map( ( [ name, attributes = {}, inner = [] ] ) => ( {
		name,
		attributes,
		innerBlocks: asBlocks( inner ),
	} ) );

const definitions = byComponent(
	import.meta.glob< PropDefinitions >(
		'../../../components/{content,page-structure,live,interactive}/*/props.ts',
		{
			eager: true,
			import: 'PROPS',
		}
	)
);

describe.each( Object.keys( presetFiles ).sort() )( '%s', ( component ) => {
	const { PRESETS = [], DEFAULT_PRESET } = presetFiles[ component ] ?? {};
	const icons = ICONS;
	const json = blockJsons[ component ];
	const registered = () =>
		getBlockVariations( json?.name ?? '', 'inserter' ) ?? [];

	it( 'registers every preset as a variation, the default preset as the default', () => {
		expect( registered().map( ( variation ) => variation.name ) ).toEqual(
			PRESETS.map( ( preset ) => preset.name )
		);
		// A component with no presets (the Section) has no variations, so no default one.
		expect(
			registered().find( ( variation ) => variation.isDefault )?.name
		).toBe( PRESETS.length ? DEFAULT_PRESET?.name : undefined );
	} );

	// WHY: whatever a new block starts with is published if an editor misses it. Placeholders
	// show what goes where and are never saved (core/hosts/wordpress/parts-to-blocks.ts).
	it( 'starts a new block with placeholders only: no text, address or image', () => {
		const parts = partFiles[ component ] ?? {};
		expect(
			written(
				asBlocks(
					toBlocks(
						resolveParts(
							parts,
							( DEFAULT_PRESET?.parts ?? [] ) as never
						)
					)
				)
			)
		).toEqual( [] );
	} );

	describe.each( PRESETS )( 'the $name preset', ( preset ) => {
		const inWordPress = () =>
			registered().find( ( item ) => item.name === preset.name );

		it( 'inserts placeholders only: no text, address or image', () => {
			expect(
				written(
					asBlocks(
						( inWordPress()?.innerBlocks ??
							[] ) as unknown as BlockTemplate
					)
				)
			).toEqual( [] );
		} );

		it( 'starts with a block for each of its parts', () => {
			expect( inWordPress()?.innerBlocks ).toHaveLength(
				preset.parts.length
			);
		} );

		// WHY: in the inserter, a preset's icon and the block's name in its title say which
		// block it is and how it looks. An icon core/hosts/wordpress/icons.ts doesn't list would
		// show none.
		it( 'names an icon WordPress has, and a title that starts with the block’s name', () => {
			expect( [ preset.wpIcon, preset.wpIcon in icons ] ).toEqual( [
				preset.wpIcon,
				true,
			] );
			expect( inWordPress()?.icon ).toBe( icons[ preset.wpIcon ] );
			expect(
				inWordPress()?.title.startsWith( `${ json?.title }: ` )
			).toBe( true );
		} );

		// FIX: a Puck-only prop (the Section's `anchor`) would replace WordPress's own.
		it( 'sets only props WordPress has', () => {
			const own = definitions[ component ] ?? {};
			const puckOnly = Object.keys(
				inWordPress()?.attributes ?? {}
			).filter( ( key ) => ! own[ key ] || ! inHost( own[ key ], 'wp' ) );
			expect( puckOnly ).toEqual( [] );
		} );

		it( 'previews its parts in the inserter, with its props and sample text', () => {
			const example = inWordPress()?.example as
				| {
						attributes: Record< string, unknown >;
						innerBlocks: Block[];
				  }
				| undefined;
			expect( example?.attributes ).toMatchObject(
				inWordPress()?.attributes ?? {}
			);
			expect( example?.innerBlocks ).toHaveLength(
				inWordPress()?.innerBlocks?.length ?? 0
			);
			expect( JSON.stringify( example?.innerBlocks ) ).not.toContain(
				'"placeholder"'
			);
		} );

		// WHY: a design with a background shows one in the preview, as the block's own does.
		it( 'previews a background design with a sample image it never saves', () => {
			const saved = ( inWordPress()?.attributes ?? {} ) as Record<
				string,
				unknown
			>;
			const example = inWordPress()?.example as
				{ attributes: Record< string, unknown > } | undefined;
			const added = Object.entries( example?.attributes ?? {} )
				.filter( ( [ key, value ] ) => saved[ key ] !== value )
				.map( ( [ , value ] ) => value );
			expect( added ).toEqual(
				preset.background ? [ IMAGE_SAMPLE.url ] : []
			);
		} );

		// WHY: a value that isn't a choice saves, but no rule matches it and the sidebar shows
		// nothing selected.
		it( 'sets only values its component offers', () => {
			const own = definitions[ component ] ?? {};
			const strays = Object.entries( preset.props )
				.filter( ( [ key, value ] ) => {
					const definition = own[ key ];
					return (
						! definition ||
						( definition.type === 'choice' &&
							! definition.options.some(
								( option ) => option.value === value
							) )
					);
				} )
				.map( ( [ key ] ) => key );
			expect( strays ).toEqual( [] );
		} );
	} );
} );

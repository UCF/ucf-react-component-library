import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { defaultsIn } from '@/core/hosts/read-props';
import { argTypesOf } from '@/core/hosts/storybook/props-to-controls';
import '@/components/primitives/image/style.css';
import '@/components/primitives/heading/style.css';
import '@/components/primitives/paragraph/style.css';
import MosaicGrid from '../../MosaicGrid.tsx';
import {
	MosaicGridImage,
	MosaicGridIntro,
	MosaicGridCTA,
} from '../../MosaicGridTiles.tsx';
import { PROPS } from '../../props.ts';
import '../../style.css';

type Width = 'standard' | 'double';
type StoryArgs = ComponentProps< typeof MosaicGrid > & {
	showIntro: boolean;
	introTitle: string;
	introBody: string;
	introHref: string;
	introWidth: Width;
	showCta: boolean;
	ctaTitle: string;
	ctaDescription: string;
	ctaHref: string;
	ctaWidth: Width;
	ctaLinkTarget: 'same' | 'new';
	imageCount: number;
	imageWidths: 'standard' | 'first' | 'last' | 'mixed';
	imageContent: 'title-link' | 'title' | 'link' | 'image';
};
const names = [ 'Sciences', 'Engineering', 'Business', 'Education', 'Arts' ];
const meta = {
	title: 'Content (Server)/Mosaic Grid',
	tags: [ 'server' ],
	component: MosaicGrid,
	args: {
		...defaultsIn( PROPS, 'puck' ),
		showIntro: true,
		introTitle: 'Explore Our Colleges',
		introBody: 'Discover academic opportunities across UCF.',
		introHref: '#colleges',
		introWidth: 'double',
		showCta: true,
		ctaTitle: 'View All Colleges',
		ctaDescription: '',
		ctaHref: '#colleges',
		ctaWidth: 'standard',
		ctaLinkTarget: 'same',
		imageCount: 5,
		imageWidths: 'standard',
		imageContent: 'title-link',
	},
	argTypes: {
		...argTypesOf( PROPS ),
		children: { table: { disable: true } },
		preset: { table: { disable: true } },
		content: { table: { disable: true } },
		imageCount: {
			name: 'Image count',
			control: { type: 'number', min: 1, step: 1 },
			table: { category: 'Images' },
		},
		imageWidths: {
			name: 'Image widths',
			control: 'select',
			options: [ 'standard', 'first', 'last', 'mixed' ],
			table: { category: 'Images' },
		},
		imageContent: {
			name: 'Image content',
			control: 'select',
			options: [ 'title-link', 'title', 'link', 'image' ],
			table: { category: 'Images' },
		},
		showIntro: { control: 'boolean', table: { category: 'Introduction' } },
		introTitle: {
			control: 'text',
			if: { arg: 'showIntro', truthy: true },
			table: { category: 'Introduction' },
		},
		introBody: {
			control: 'text',
			if: { arg: 'showIntro', truthy: true },
			table: { category: 'Introduction' },
		},
		introHref: {
			control: 'text',
			if: { arg: 'showIntro', truthy: true },
			table: { category: 'Introduction' },
		},
		introWidth: {
			control: 'inline-radio',
			options: [ 'standard', 'double' ],
			if: { arg: 'showIntro', truthy: true },
			table: { category: 'Introduction' },
		},
		showCta: { control: 'boolean', table: { category: 'Call to action' } },
		ctaTitle: {
			control: 'text',
			if: { arg: 'showCta', truthy: true },
			table: { category: 'Call to action' },
		},
		ctaDescription: {
			control: 'text',
			if: { arg: 'showCta', truthy: true },
			table: { category: 'Call to action' },
		},
		ctaHref: {
			control: 'text',
			if: { arg: 'showCta', truthy: true },
			table: { category: 'Call to action' },
		},
		ctaWidth: {
			control: 'inline-radio',
			options: [ 'standard', 'double' ],
			if: { arg: 'showCta', truthy: true },
			table: { category: 'Call to action' },
		},
		ctaLinkTarget: {
			control: 'inline-radio',
			options: [ 'same', 'new' ],
			if: { arg: 'showCta', truthy: true },
			table: { category: 'Call to action' },
		},
	},
	render: ( {
		showIntro,
		introTitle,
		introBody,
		introHref,
		introWidth,
		showCta,
		ctaTitle,
		ctaDescription,
		ctaHref,
		ctaWidth,
		ctaLinkTarget,
		imageCount,
		imageWidths,
		imageContent,
		...args
	} ) => {
		const count = Number.isFinite( imageCount )
			? Math.max( 1, Math.floor( imageCount ) )
			: 5;
		return (
			<MosaicGrid { ...args }>
				{ showIntro && (
					<MosaicGridIntro
						title={ introTitle }
						description={ introBody }
						href={ introHref }
						tileWidth={ introWidth }
					/>
				) }
				{ Array.from( { length: count }, ( _, i ) => {
					const title = names[ i % names.length ] ?? 'College';
					const double =
						( imageWidths === 'first' && i === 0 ) ||
						( imageWidths === 'last' && i === count - 1 ) ||
						( imageWidths === 'mixed' && i % 3 === 0 );
					return (
						<MosaicGridImage
							key={ i }
							title={
								imageContent === 'title-link' ||
								imageContent === 'title'
									? title
									: ''
							}
							href={
								imageContent === 'title-link' ||
								imageContent === 'link'
									? `#college-${ i + 1 }`
									: ''
							}
							imageAlt={
								imageContent === 'link'
									? `Explore ${ title }`
									: ''
							}
							imageSrc={`https://picsum.photos/seed/ucf-campus-${i}/600/600`}
							tileWidth={ double ? 'double' : 'standard' }
						/>
					);
				} ) }
				{ showCta && (
					<MosaicGridCTA
						title={ ctaTitle }
						description={ ctaDescription }
						href={ ctaHref }
						tileWidth={ ctaWidth }
						linkTarget={ ctaLinkTarget }
					/>
				) }
			</MosaicGrid>
		);
	},
} satisfies Meta< StoryArgs >;
export default meta;
type Story = StoryObj< typeof meta >;
export const Default: Story = {};
export const ImagesOnly: Story = { args: { showIntro: false, showCta: false } };
export const WithIntroduction: Story = { args: { showCta: false } };
export const WithCallToAction: Story = { args: { showIntro: false } };
export const MixedTileWidths: Story = { args: { imageWidths: 'mixed' } };

export const BalancedLayout: Story = {
	args: {
		layout: 'balanced',
		showIntro: false,
		showCta: false,
		imageCount: 6,
	},
};
export const LastExpandsLayout: Story = {
	args: { layout: 'last', showIntro: false, showCta: false, imageCount: 6 },
};
export const AdaptiveLayout: Story = {
	args: {
		layout: 'adaptive',
		showIntro: false,
		showCta: false,
		imageCount: 6,
	},
};

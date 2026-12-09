import type { CSSProperties } from 'react';
import type { LayoutSpans } from './layout-children.tsx';

function spanStyle( spans?: LayoutSpans ): CSSProperties | undefined {
	return spans
		? ( {
				'--mosaic-span-desktop': spans.desktop,
				'--mosaic-span-tablet': spans.tablet,
			} as CSSProperties )
		: undefined;
}
import Image from '@/components/primitives/image/Image';
import Heading from '@/components/primitives/heading/Heading';
import Paragraph from '@/components/primitives/paragraph/Paragraph';
import { isLinkable } from '@/core/hosts/prop-definitions';

type Width = 'standard' | 'double';
type Target = 'same' | 'new';
export type MosaicGridImageProps = {
	layoutSpans?: LayoutSpans;
	imageSrc: string;
	imageAlt?: string;
	imageId?: number;
	title?: string;
	href?: string;
	tileWidth?: Width;
	imagePosition?: 'center' | 'top' | 'bottom';
	linkTarget?: Target;
};
export function MosaicGridImage( {
	imageSrc,
	imageAlt = '',
	imageId,
	title = '',
	href = '',
	tileWidth = 'standard',
	imagePosition = 'center',
	linkTarget = 'same',
	layoutSpans,
}: MosaicGridImageProps ) {
	const linked =
		isLinkable( href ) && Boolean( title.trim() || imageAlt.trim() );
	const external = linked && linkTarget === 'new';
	const content = (
		<>
			<Image
				className="ucf-c-mosaic-grid__tile-image"
				url={ imageSrc }
				alt={ imageAlt }
				id={ imageId }
			/>
			{ title && (
				<span className="ucf-c-mosaic-grid__tile-title">{ title }</span>
			) }
		</>
	);
	return (
		<div
			className="ucf-c-mosaic-grid__tile ucf-c-mosaic-grid__tile--image"
			data-tile-width={ tileWidth }
			data-image-position={ imagePosition }
			style={ spanStyle( layoutSpans ) }
		>
			{ linked ? (
				<a
					className="ucf-c-mosaic-grid__tile-link"
					href={ href }
					aria-label={ `${ title.trim() || imageAlt.trim() }${ external ? ' (opens in a new tab)' : '' }` }
					target={ external ? '_blank' : undefined }
					rel={ external ? 'noopener noreferrer' : undefined }
				>
					{ content }
				</a>
			) : (
				<div className="ucf-c-mosaic-grid__tile-link">{ content }</div>
			) }
		</div>
	);
}
export type MosaicGridIntroProps = {
	layoutSpans?: LayoutSpans;
	title: string;
	description?: string;
	href?: string;
	tileWidth?: Width;
};
export type MosaicGridCTAProps = MosaicGridIntroProps & { linkTarget?: Target };
function Panel( {
	title,
	description,
	href = '',
	tileWidth,
	linkTarget = 'same',
	layoutSpans,
	intro,
}: MosaicGridCTAProps & { intro: boolean } ) {
	const linked = isLinkable( href ) && Boolean( title.trim() );
	const external = linked && ! intro && linkTarget === 'new';
	const content = (
		<>
			<Heading
				level={ intro ? 2 : 3 }
				className={
					intro
						? 'ucf-c-mosaic-grid__intro-title'
						: 'ucf-c-mosaic-grid__cta-title'
				}
				content={
					<>
						{ title }
						{ external && ' (opens in a new tab)' }
					</>
				}
			/>
			{ description && (
				<Paragraph
					className={
						intro
							? 'ucf-c-mosaic-grid__intro-text'
							: 'ucf-c-mosaic-grid__cta-description'
					}
					content={ description }
				/>
			) }
			{ linked && <span aria-hidden="true">↗</span> }
		</>
	);
	return (
		<div
			className={ `ucf-c-mosaic-grid__tile ucf-c-mosaic-grid__tile--${ intro ? 'intro' : 'cta' }` }
			data-tile-width={ tileWidth ?? ( intro ? 'double' : 'standard' ) }
			style={ spanStyle( layoutSpans ) }
		>
			{ linked ? (
				<a
					className="ucf-c-mosaic-grid__panel-link"
					href={ href }
					target={ external ? '_blank' : undefined }
					rel={ external ? 'noopener noreferrer' : undefined }
				>
					{ content }
				</a>
			) : (
				<div className="ucf-c-mosaic-grid__intro-content">
					{ content }
				</div>
			) }
		</div>
	);
}
export function MosaicGridIntro( props: MosaicGridIntroProps ) {
	return <Panel { ...props } intro />;
}
export function MosaicGridCTA( props: MosaicGridCTAProps ) {
	return <Panel { ...props } intro={ false } />;
}

/**
 * The Column: one track of a Columns. Its layouts are in Primitives/Columns.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';

import { expect } from 'storybook/test';

import Button from '@/components/primitives/button/Button';
import '@/components/primitives/button/style.css';
import { defaultsIn } from '@/core/hosts/read-props';
import { argTypesOf } from '@/core/hosts/storybook/props-to-controls';
import Column from '../../Column.tsx';
import { PROPS } from '../../props.ts';
import '../../style.css';

const meta = {
	// SYNC: the group names and tags are explained in .storybook/preview.ts.
	title: 'Primitives/Column',
	tags: [ 'ssr' ],
	component: Column,
	argTypes: argTypesOf( PROPS ),
	args: defaultsIn( PROPS, 'puck' ),
	render: ( args ) => (
		<Column { ...args }>
			<h3>A column</h3>
			<p>Anything goes in a Column; blocks inside it are a gap apart.</p>
			<p>A second paragraph.</p>
		</Column>
	),
} satisfies Meta< typeof Column >;

export default meta;

type Story = StoryObj< typeof meta >;

export const Default: Story = {};

/** Row: its blocks side by side, as wide as their content, wrapping when there is no room. */
export const Row: Story = {
	args: { direction: 'row' },
	render: ( args ) => (
		<Column { ...args }>
			<Button text="Start your application" />
			<Button variant="outline" text="Request information" />
		</Column>
	),
	play: async ( { canvasElement } ) => {
		const [ first, second ] = [
			...canvasElement.querySelectorAll( '.ucf-c-button' ),
		].map( ( button ) => button.getBoundingClientRect() );
		const content = canvasElement
			.querySelector( '.ucf-c-column__content' )!
			.getBoundingClientRect();
		// Side by side when both fit, the second on a new line when they don't.
		if ( first!.width + second!.width < content.width ) {
			await expect( second!.top ).toBeCloseTo( first!.top, 0 );
			await expect( second!.left ).toBeGreaterThan( first!.right );
		} else {
			await expect( second!.top ).toBeGreaterThan( first!.top );
		}
	},
};

const twoButtons = ( args: Story[ 'args' ] ) => (
	<Column { ...args }>
		<Button text="Apply" />
		<Button variant="outline" text="Visit" />
	</Column>
);

/** A Row spread to both edges. */
export const RowSpaceBetween: Story = {
	args: { direction: 'row', justify: 'space-between' },
	render: twoButtons,
	play: async ( { canvasElement } ) => {
		const [ first, second ] = [
			...canvasElement.querySelectorAll( '.ucf-c-button' ),
		].map( ( button ) => button.getBoundingClientRect() );
		const content = canvasElement
			.querySelector( '.ucf-c-column__content' )!
			.getBoundingClientRect();
		await expect( first!.left ).toBeCloseTo( content.left, 0 );
		await expect( second!.right ).toBeCloseTo( content.right, 0 );
	},
};

/** A tight Row: its blocks the tight gap (spacing-20) apart. */
export const RowTight: Story = {
	args: { direction: 'row', gap: 'tight' },
	render: twoButtons,
	play: async ( { canvasElement } ) => {
		const [ first, second ] = [
			...canvasElement.querySelectorAll( '.ucf-c-button' ),
		].map( ( button ) => button.getBoundingClientRect() );
		const rem = parseFloat(
			getComputedStyle( document.documentElement ).fontSize
		);
		await expect( second!.left - first!.right ).toBeCloseTo( 0.5 * rem, 0 );
	},
};

/** A wide Stack: its blocks the wide gap (spacing-60) apart. */
export const StackWide: Story = {
	args: { gap: 'wide' },
	render: twoButtons,
	play: async ( { canvasElement } ) => {
		const [ first, second ] = [
			...canvasElement.querySelectorAll( '.ucf-c-button' ),
		].map( ( button ) => button.getBoundingClientRect() );
		const rem = parseFloat(
			getComputedStyle( document.documentElement ).fontSize
		);
		await expect( second!.top - first!.bottom ).toBeCloseTo( 2 * rem, 0 );
	},
};

/** A right-aligned Stack: each block as wide as its content, against the right edge. */
export const StackRight: Story = {
	args: { justify: 'right' },
	render: twoButtons,
	play: async ( { canvasElement } ) => {
		const content = canvasElement
			.querySelector( '.ucf-c-column__content' )!
			.getBoundingClientRect();
		for ( const button of canvasElement.querySelectorAll(
			'.ucf-c-button'
		) ) {
			const box = button.getBoundingClientRect();
			await expect( box.right ).toBeCloseTo( content.right, 0 );
			await expect( box.width ).toBeLessThan( content.width );
		}
	},
};

/** A centered Stack: each block as wide as its content, in the middle of the column. */
export const StackCentered: Story = {
	args: { justify: 'center' },
	render: twoButtons,
	play: async ( { canvasElement } ) => {
		const content = canvasElement
			.querySelector( '.ucf-c-column__content' )!
			.getBoundingClientRect();
		for ( const button of canvasElement.querySelectorAll(
			'.ucf-c-button'
		) ) {
			const box = button.getBoundingClientRect();
			await expect( box.left + box.width / 2 ).toBeCloseTo(
				content.left + content.width / 2,
				0
			);
		}
	},
};

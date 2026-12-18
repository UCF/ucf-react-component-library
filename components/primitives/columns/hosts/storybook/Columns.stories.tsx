/**
 * The Columns: each distribution, and a check of the 12-column layout at every story width.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import Section from '@/components/page-structure/section/Section';
import '@/components/page-structure/section/style.css';
import Button from '@/components/primitives/button/Button';
import '@/components/primitives/button/style.css';
import Column from '@/components/primitives/column/Column';
import '@/components/primitives/column/style.css';
import Heading from '@/components/primitives/heading/Heading';
import '@/components/primitives/heading/style.css';
import Paragraph from '@/components/primitives/paragraph/Paragraph';
import '@/components/primitives/paragraph/style.css';
import Table from '@/components/primitives/table/Table';
import '@/components/primitives/table/style.css';
import type { Composition } from '@/core/design/compositions';
import { defaultsIn } from '@/core/hosts/read-props';
import { argTypesOf } from '@/core/hosts/storybook/props-to-controls';
import Columns, { type ColumnsProps } from '../../Columns.tsx';
import { PROPS } from '../../props.ts';
import '../../style.css';

const defaults = defaultsIn( PROPS, 'puck' );

// How many columns each distribution names.
const COUNT: Record< string, number > = {
	'1:1': 2,
	'2:1': 2,
	'1:2': 2,
	'1:1:1': 3,
	'1:1:1:1': 4,
};

/**
 * Columns with numbered columns, as many as the distribution names.
 *
 * @param props The Columns's props.
 */
const Example = ( props: ColumnsProps ) => (
	<Columns { ...props }>
		{ Array.from(
			{ length: COUNT[ props.distribution ?? '1:1' ] ?? 2 },
			( _, index ) => (
				<Column key={ index }>
					<h3>Column { index + 1 }</h3>
					<p>
						Body copy in a column, long enough to wrap onto a second
						line at most widths.
					</p>
				</Column>
			)
		) }
	</Columns>
);

const meta = {
	// SYNC: the group names and tags are explained in .storybook/preview.ts.
	title: 'Primitives/Columns',
	tags: [ 'ssr' ],
	component: Columns,
	argTypes: argTypesOf( PROPS ),
	args: defaults,
	render: ( args ) => <Example { ...args } />,
} satisfies Meta< typeof Columns >;

export default meta;

type Story = StoryObj< typeof meta >;

export const Default: Story = {};

export const LeftWider: Story = { args: { distribution: '2:1' } };

export const RightWider: Story = { args: { distribution: '1:2' } };

export const Three: Story = { args: { distribution: '1:1:1' } };

export const Four: Story = { args: { distribution: '1:1:1:1' } };

/**
 * Every distribution, measured: below 36rem of Columns one column; from 36rem two (three and four
 * two to a row); from 48rem all, on the 12-column grid (style.css says why).
 */
export const Layout: Story = {
	render: () => (
		<div style={ { display: 'grid', gap: '3rem' } }>
			{ Object.keys( COUNT ).map( ( distribution ) => (
				<div key={ distribution } data-check={ distribution }>
					<Example
						distribution={
							distribution as ColumnsProps[ 'distribution' ]
						}
					/>
				</div>
			) ) }
		</div>
	),
	play: async ( { canvasElement } ) => {
		const rem = parseFloat(
			getComputedStyle( document.documentElement ).fontSize
		);
		const failures: string[] = [];
		for ( const check of canvasElement.querySelectorAll< HTMLElement >(
			'[data-check]'
		) ) {
			const name = check.dataset.check ?? '';
			const grid = check.querySelector< HTMLElement >(
				'.ucf-c-columns__grid'
			);
			const cells = [ ...( grid?.children ?? [] ) ].map( ( cell ) =>
				cell.getBoundingClientRect()
			);
			const width = grid?.getBoundingClientRect().width ?? 0;
			const gap = parseFloat( getComputedStyle( grid! ).columnGap );
			// The width of `span` tracks of 12, with their gaps.
			const span = ( n: number ) =>
				( ( width - 11 * gap ) / 12 ) * n + gap * ( n - 1 );
			const expected =
				width < 36 * rem
					? cells.map( () => width )
					: {
							'1:1': [ 6, 6 ],
							'2:1': [ 8, 4 ],
							'1:2': [ 4, 8 ],
							'1:1:1':
								width < 48 * rem ? [ 6, 6, 6 ] : [ 4, 4, 4 ],
							'1:1:1:1':
								width < 48 * rem
									? [ 6, 6, 6, 6 ]
									: [ 3, 3, 3, 3 ],
						}[ name ]!.map( span );
			cells.forEach( ( cell, index ) => {
				const want = expected[ index ] ?? Number.NaN;
				if ( ! ( Math.abs( cell.width - want ) <= 1 ) ) {
					failures.push(
						`${ name }, column ${ index + 1 } at ${ Math.round(
							width
						) }px: ${ cell.width.toFixed( 1 ) }px, not ${ want.toFixed( 1 ) }px`
					);
				}
			} );
		}
		await expect( failures ).toEqual( [] );
	},
};

/**
 * Content wider than its column, a Compare table, in a plain wrapper as Puck's editor puts each
 * block in: it scrolls inside its column, and no column grows (column/style.css says why).
 */
export const WideContent: Story = {
	args: { distribution: '1:1:1' },
	render: ( args ) => (
		<Columns { ...args }>
			<Column>
				<div data-check="wrapper">
					<Table variant="compare" caption="Compare" />
				</div>
			</Column>
			<Column>
				<p>Second column.</p>
			</Column>
			<Column>
				<p>Third column.</p>
			</Column>
		</Columns>
	),
	play: async ( { canvasElement } ) => {
		const column = canvasElement.querySelector( '.ucf-c-column' )!;
		const wrapper = canvasElement.querySelector(
			'[data-check="wrapper"]'
		)!;
		const table =
			canvasElement.querySelector< HTMLElement >( '.ucf-c-table' )!;

		await expect(
			wrapper.getBoundingClientRect().width
		).toBeLessThanOrEqual( column.getBoundingClientRect().width + 1 );
		await expect( table.scrollWidth ).toBeGreaterThan( table.clientWidth );
	},
};

/**
 * A main side and an aside as wide as its content: the theme's call to action, built from
 * primitives in a gold Section. Below 36rem the aside goes under the main side.
 */
export const MainAndAside: Story = {
	args: { distribution: '1:auto', valign: 'center' },
	// WHY section: false: it brings its own Section, gold until the Composition menu picks one.
	parameters: { section: false },
	render: ( args, { globals } ) => (
		<Section
			composition={ ( globals.composition ?? 'gold' ) as Composition }
		>
			<Columns { ...args }>
				<Column>
					<Heading content="Ready when you are" />
					<Paragraph content="One sentence that says what happens next." />
				</Column>
				<Column direction="row">
					<Button text="Start your application" />
					<Button variant="outline" text="Request information" />
				</Column>
			</Columns>
		</Section>
	),
	play: async ( { canvasElement } ) => {
		const rem = parseFloat(
			getComputedStyle( document.documentElement ).fontSize
		);
		const grid = canvasElement.querySelector< HTMLElement >(
			'.ucf-c-columns__grid'
		)!;
		const [ main, aside ] = [ ...grid.children ].map( ( cell ) =>
			cell.getBoundingClientRect()
		);
		const width = grid.getBoundingClientRect().width;
		if ( width < 36 * rem ) {
			await expect( aside!.top ).toBeGreaterThanOrEqual( main!.bottom );
			return;
		}
		const gap = parseFloat( getComputedStyle( grid ).columnGap );
		await expect( main!.width + gap + aside!.width ).toBeCloseTo(
			width,
			0
		);
		// SPEC: the aside stops at half; wider buttons wrap inside it (style.css, fit-content).
		await expect( aside!.width ).toBeLessThanOrEqual( width / 2 + 1 );
	},
};

/** An aside with long text stops at half the width and wraps, so the main side keeps its room. */
export const LongAside: Story = {
	args: { distribution: '1:auto' },
	render: ( args ) => (
		<Columns { ...args }>
			<Column>
				<p>Main side.</p>
			</Column>
			<Column>
				<p>
					An aside with far more text than an aside should hold, long
					enough to be wider than the whole Columns on one line.
				</p>
			</Column>
		</Columns>
	),
	play: async ( { canvasElement } ) => {
		const grid = canvasElement.querySelector< HTMLElement >(
			'.ucf-c-columns__grid'
		)!;
		const rem = parseFloat(
			getComputedStyle( document.documentElement ).fontSize
		);
		const width = grid.getBoundingClientRect().width;
		const aside = grid.children[ 1 ]!.getBoundingClientRect();
		// WHY: stacked, below 36rem, the aside is full width, as every column is.
		await expect( aside.width ).toBeLessThanOrEqual(
			width < 36 * rem ? width + 1 : width / 2 + 1
		);
	},
};

/**
 * Reversed: side by side, the columns swap sides and keep their spans, so 2:1's wide first column
 * is on the right; stacked, below 36rem, they keep the order they were placed in.
 */
export const Reversed: Story = {
	args: { distribution: '2:1', order: 'reverse' },
	play: async ( { canvasElement } ) => {
		const rem = parseFloat(
			getComputedStyle( document.documentElement ).fontSize
		);
		const grid = canvasElement.querySelector< HTMLElement >(
			'.ucf-c-columns__grid'
		)!;
		const [ first, second ] = [ ...grid.children ].map( ( cell ) =>
			cell.getBoundingClientRect()
		);
		if ( grid.getBoundingClientRect().width < 36 * rem ) {
			await expect( second!.top ).toBeGreaterThanOrEqual( first!.bottom );
			return;
		}
		await expect( first!.left ).toBeGreaterThan( second!.left );
		await expect( first!.width ).toBeGreaterThan( second!.width );
		// The columns' own text still runs left to right.
		await expect( getComputedStyle( grid.children[ 0 ]! ).direction ).toBe(
			'ltr'
		);
	},
};

/** Bottom: side by side, a shorter column sits at the foot of the taller one. */
export const Bottom: Story = {
	args: { valign: 'bottom' },
	render: ( args ) => (
		<Columns { ...args }>
			<Column>
				<h3>A taller column</h3>
				<p>
					Body copy in a column, long enough to wrap onto a second
					line at most widths, and a third at narrow ones.
				</p>
				<p>A second paragraph.</p>
			</Column>
			<Column>
				<Button text="Apply" />
			</Column>
		</Columns>
	),
	play: async ( { canvasElement } ) => {
		const rem = parseFloat(
			getComputedStyle( document.documentElement ).fontSize
		);
		const grid = canvasElement.querySelector< HTMLElement >(
			'.ucf-c-columns__grid'
		)!;
		const [ tall, short ] = [ ...grid.children ].map( ( cell ) =>
			cell.getBoundingClientRect()
		);
		if ( grid.getBoundingClientRect().width < 36 * rem ) {
			await expect( short!.top ).toBeGreaterThanOrEqual( tall!.bottom );
			return;
		}
		await expect( short!.bottom ).toBeCloseTo( tall!.bottom, 0 );
		await expect( short!.top ).toBeGreaterThan( tall!.top );
	},
};

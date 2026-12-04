/**
 * CONTEXT: the Call to Action layout: the one gold band on a page, asking for the action the page
 * exists for. Its text on the left, its buttons on the right; stacked on a narrow screen.
 * SPEC: the block theme's call-to-action pattern.
 */
import type { Layout } from '../types.ts';

export const LAYOUT = {
	name: 'call-to-action',
	title: 'Call to Action',
	description:
		'The one gold band on a page, asking for the action the page exists for. Use at the end.',
	tree: {
		block: 'Section',
		props: { composition: 'gold' },
		children: [
			{
				block: 'Columns',
				props: { distribution: '1:auto', valign: 'center' },
				children: [
					{
						block: 'Column',
						children: [
							{
								block: 'Heading',
								props: { content: 'Ready when you are' },
							},
							{
								block: 'Paragraph',
								props: {
									content:
										'One sentence that says what happens next.',
								},
							},
						],
					},
					{
						block: 'Column',
						props: { direction: 'row' },
						children: [
							{
								block: 'Button',
								props: { text: 'Start your application' },
							},
							{
								block: 'Button',
								props: {
									text: 'Request information',
									variant: 'outline',
								},
							},
						],
					},
				],
			},
		],
	},
} as const satisfies Layout;

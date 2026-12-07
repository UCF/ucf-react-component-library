/**
 * CONTEXT: a layout: a designed arrangement of primitives and components, as data. It has no
 * markup or CSS of its own; every host builds its own form from the tree (render.tsx, to-puck.ts).
 * WHY the Puck keys as block names: they are the names the README tells hosts to register
 * the primitives under, so a tree is Puck's data with the slots spelled out.
 */
import type { SectionEditableProps } from '@/components/page-structure/section/props';
import type { ButtonEditableProps } from '@/components/primitives/button/props';
import type { ColumnEditableProps } from '@/components/primitives/column/props';
import type { ColumnsEditableProps } from '@/components/primitives/columns/props';
import type { HeadingEditableProps } from '@/components/primitives/heading/props';
import type { ParagraphEditableProps } from '@/components/primitives/paragraph/props';

/** One block in a layout: its props as a host stores them, and what goes inside it. */
export type LayoutNode =
	| {
			block: 'Section';
			props?: Partial< SectionEditableProps >;
			children: readonly LayoutNode[];
	  }
	| {
			block: 'Columns';
			props?: Partial< ColumnsEditableProps >;
			children: readonly LayoutNode[];
	  }
	| {
			block: 'Column';
			props?: Partial< ColumnEditableProps >;
			children: readonly LayoutNode[];
	  }
	| { block: 'Heading'; props: Partial< HeadingEditableProps > }
	| { block: 'Paragraph'; props: Partial< ParagraphEditableProps > }
	| { block: 'Button'; props: Partial< ButtonEditableProps > };

/** A layout: a name, what editors see, and its tree. The root is a Section, a band of the page. */
export type Layout = {
	name: string;
	title: string;
	description: string;
	tree: Extract< LayoutNode, { block: 'Section' } >;
};

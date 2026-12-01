/**
 * Step 6 · Puck · every component · Puck's own config shape, without depending on Puck. Our
 * contract for props is ../prop-definitions.ts.
 *
 * UPSTREAM: follows `@puckeditor/core`'s `ComponentConfig` (0.24); tests/puck.test.tsx checks every
 * config against the real types.
 */

import type {
	ComponentType,
	ElementType,
	ReactElement,
	ReactNode,
} from 'react';

import type { Editor, Extensions } from '@tiptap/core';

import type { Link } from '../prop-definitions.ts';

// ── Fields ─────────────────────────────────────────────────────────────────────────────────────

type Option = { label: string; value: string };

/** A field for a string: free text, formatted text, or one of a list. */
export type PuckScalarField =
	| { type: 'text' | 'textarea'; label?: string; placeholder?: string }
	| { type: 'select' | 'radio'; label?: string; options: Option[] }
	| PuckRichtextField;

/** What a rich-text field's menus get. Only the props used here are typed. */
type PuckRichtextMenuProps = {
	children: ReactNode;
	editor: Editor | null;
	readOnly: boolean;
};

/**
 * Formatted text, stored as HTML (core/hosts/puck/richtext-field.tsx).
 * UPSTREAM: `RichtextField` in `@puckeditor/core`. `options` turns off Puck's own extensions by
 * name; `tiptap.extensions` adds ours.
 */
export type PuckRichtextField = {
	type: 'richtext';
	label?: string;
	contentEditable?: boolean;
	options?: Partial<
		Record<
			| 'blockquote'
			| 'code'
			| 'codeBlock'
			| 'heading'
			| 'horizontalRule'
			| 'strike'
			| 'textAlign'
			| 'underline',
			false
		>
	>;
	tiptap?: { extensions?: Extensions };
	renderMenu?: ( props: PuckRichtextMenuProps ) => ReactNode;
	renderInlineMenu?: ( props: PuckRichtextMenuProps ) => ReactNode;
};

/**
 * A field that draws its own control: a list prop's checkboxes (core/hosts/puck/list-field.tsx).
 * UPSTREAM: `CustomField` in `@puckeditor/core`. Puck draws no label around it, so the control
 * labels itself.
 */
export type PuckCustomField< Value > = {
	type: 'custom';
	label?: string;
	render: ( props: {
		field: { label?: string };
		name: string;
		id: string;
		value: Value;
		onChange: ( value: Value ) => void;
		readOnly?: boolean;
	} ) => ReactElement;
};

// ── Slots and render ───────────────────────────────────────────────────────────────────────────

/** A slot: the components placed inside. */
export type PuckSlotField = {
	type: 'slot';
	label?: string;
	allow?: string[];
	disallow?: string[];
};

/**
 * A group of fields stored as one object: a card's content, a link's text and address.
 * UPSTREAM: Puck types `objectFields` by the object's own shape, so this does too.
 */
export type PuckObjectField< Value > = {
	type: 'object';
	label?: string;
	objectFields: {
		[ Key in keyof Value ]-?: PuckFieldFor< NonNullable< Value[ Key ] > >;
	};
};

/** The field Puck takes for a prop of type `Value`. */
export type PuckFieldFor< Value > = [ Value ] extends [ PuckSlot ]
	? PuckSlotField
	: Value extends readonly ( infer Item )[]
		? Item extends string
			? PuckCustomField< Value >
			: // UPSTREAM: Puck takes a custom field for any prop (the Section Nav's links).
				PuckArrayField< Item > | PuckCustomField< Value >
		: Value extends object
			? PuckObjectField< Value >
			: PuckScalarField;

/** Any field. */
export type PuckField =
	| PuckScalarField
	| PuckCustomField< readonly string[] >
	| PuckSlotField
	| PuckObjectField< Record< string, unknown > >;

/**
 * A list of items, each with its own fields: the Hero's badges.
 * UPSTREAM: Puck types `arrayFields` and `defaultItemProps` by the item's own shape, so this does
 * too, or no config would fit Puck's `ComponentConfig`.
 */
export type PuckArrayField< Item > = {
	type: 'array';
	label?: string;
	arrayFields: {
		[ Key in keyof Item ]-?: PuckFieldFor< NonNullable< Item[ Key ] > >;
	};
	defaultItemProps?: Item;
	/** The most items an editor may add. */
	max?: number;
	/** A collapsed item's title, in place of "Item 1". */
	getItemSummary?: ( item: Item, index?: number ) => string;
};

// ── Puck's own controls ────────────────────────────────────────────────────────────────────────

/**
 * Puck's `AutoField`, `FieldLabel` and `Button`, passed in by the site so custom fields match
 * Puck's sidebar.
 * WHY passed in: the library doesn't depend on Puck. Only the props used here are typed;
 * tests/puck.test.tsx checks them against Puck's.
 */
export type PuckControls = {
	AutoField: ComponentType< {
		field: Omit< PuckArrayField< Link >, 'label' >;
		value: Link[];
		onChange: ( value: Link[] ) => void;
		readOnly?: boolean;
	} >;
	FieldLabel: ComponentType< {
		label: string;
		el?: 'label' | 'div';
		readOnly?: boolean;
		children?: ReactNode;
	} >;
	Button: ComponentType< {
		children: ReactNode;
		onClick?: () => void;
		variant?: 'primary' | 'secondary';
		disabled?: boolean;
		fullWidth?: boolean;
		type?: 'button';
	} >;
};

/**
 * Puck's `RichTextMenu`, passed in by the site so a rich-text field's menus are Puck's own.
 * WHY needed: Puck keeps a field selected only while focus stays inside it or an element its
 * menu marks; a menu of our own drawing loses the selection on every click.
 * Only the parts used here are typed; tests/puck.test.tsx checks them against Puck's.
 */
export type PuckRichTextMenu = ComponentType< { children: ReactNode } > & {
	Group: ComponentType< { children: ReactNode } >;
	Bold: ComponentType;
	Italic: ComponentType;
	ListSelect: ComponentType;
};

/**
 * A slot prop as Puck stores it: the components dropped into it.
 * SYNC: `Slot` in `@puckeditor/core`.
 */
export type PuckSlot = {
	type: string;
	props: { id?: string; [ key: string ]: unknown };
}[];

/** The props `render` gets: each slot prop arrives as a component that draws its contents. */
export type PuckRenderInput< Props > = {
	[ Key in keyof Props ]: Props[ Key ] extends PuckSlot
		? ElementType
		: Props[ Key ];
};

/**
 * What Puck passes to `render` besides the component's own props.
 * WHY listed: `render` must not hand these to the component.
 */
export type PuckRenderProps = {
	id?: string;
	puck?: unknown;
	editMode?: boolean;
};

// ── The config ─────────────────────────────────────────────────────────────────────────────────

export type PuckComponentConfig< Props > = {
	label?: string;
	fields: {
		[ Key in keyof Props ]: PuckFieldFor< Props[ Key ] >;
	};
	defaultProps: Props;
	render: (
		props: PuckRenderInput< Props > & PuckRenderProps
	) => ReactElement;
	/** Called when a field changes: returns props to store. */
	resolveData?: (
		data: { props: Props },
		params: { changed: Partial< Record< keyof Props, boolean > > }
	) => { props: Partial< Props > };
	/** Called when a field changes: returns the fields to show. */
	resolveFields?: (
		data: { props: Props },
		// UPSTREAM: Puck passes its own field types here, wider than ours; this config's are in
		// `fields` above.
		params: { fields: Record< string, unknown > }
	) => PuckComponentConfig< Props >[ 'fields' ];
};

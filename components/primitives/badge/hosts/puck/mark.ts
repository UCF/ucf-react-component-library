/**
 * The Badge as a TipTap mark, for Puck's `richtext` fields: editors select text and apply it,
 * as the theme's format does in WordPress (docs/architecture.md, "Primitives").
 *
 * UPSTREAM: Puck re-reads a richtext field's HTML through its extensions on every render, so a
 * field without this mark drops the badge's span and keeps only its text.
 * SYNC: reads and writes Badge.tsx's markup, through badgeClass().
 */
import { Mark } from '@tiptap/core';

import { badgeClass } from '../../Badge.tsx';
import { PROPS, type BadgeTone } from '../../props.ts';

const TONES = PROPS.tone.options.map( ( { value } ) => value );

const BadgeMark = Mark.create( {
	name: 'ucfBadge',

	// WHY: a badge is one run of text; typing past its end leaves it.
	inclusive: false,

	addAttributes() {
		// WHY not rendered: the tone is the class, which renderHTML writes.
		return { tone: { default: 'default', rendered: false } };
	},

	parseHTML() {
		return TONES.map( ( tone ) => ( {
			tag: `span.${ badgeClass( tone ) }`,
			attrs: { tone },
		} ) );
	},

	renderHTML( { mark } ) {
		return [
			'span',
			{ class: badgeClass( mark.attrs.tone as BadgeTone ) },
			0,
		];
	},
} );

export default BadgeMark;

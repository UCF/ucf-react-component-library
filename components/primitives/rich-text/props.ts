/**
 * The Rich Text's props, in the order Puck shows them. Its Puck fields, its story controls and
 * their defaults are built from these (core/hosts/prop-definitions.ts says how).
 */
import type { PropDefinitions, PropsOf } from '@/core/hosts/prop-definitions';

export const PROPS = {
	/** Paragraphs and lists, with bold, italic, links and badges. */
	content: {
		type: 'text',
		label: 'Text',
		control: 'rich',
		hosts: [ 'puck' ],
		default:
			'<p>Explore more than 100 bachelor’s programs, taught by faculty who put undergraduate teaching first. <span class="badge-gold">New</span></p><ul><li><p>Apply by <strong>May 1</strong> for the fall term.</p></li><li><p>Visit campus or take a virtual tour.</p></li></ul>',
	},
} as const satisfies PropDefinitions;

/** The props above, typed. */
export type RichTextEditableProps = PropsOf< typeof PROPS >;

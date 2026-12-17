/**
 * The Call to Action's props, in the order editors see them. Each key is a saved block attribute.
 * SYNC: block.json's attributes; core/testing/suites/parity.test.tsx checks. Renaming one needs a
 * block deprecation.
 * WHY the Section's props: it is a band, and renders as one (CallToAction.tsx).
 */
import { PROPS as SECTION } from '@/components/page-structure/section/props';
import type { PropDefinitions, PropsOf } from '@/core/hosts/prop-definitions';

export const PROPS = {
	/** The band's background. SPEC: gold, the one gold band on a page. */
	composition: {
		...SECTION.composition,
		panel: 'Call to Action',
		default: 'gold',
	},
	width: { ...SECTION.width, panel: 'Call to Action' },
	spacing: { ...SECTION.spacing, panel: 'Call to Action' },
	anchor: SECTION.anchor,
} as const satisfies PropDefinitions;

/** The props above, typed. */
export type CallToActionEditableProps = PropsOf< typeof PROPS >;

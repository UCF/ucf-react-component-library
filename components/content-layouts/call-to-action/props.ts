/**
 * The Call to Action's props: none. Its band (composition, width, spacing, anchor) is the
 * Section it is placed in.
 * SYNC: block.json's attributes; core/testing/suites/parity.test.tsx checks. Adding one is a
 * saved block attribute.
 */
import type { PropDefinitions, PropsOf } from '@/core/hosts/prop-definitions';

export const PROPS = {} as const satisfies PropDefinitions;

/** The props above, typed. */
export type CallToActionEditableProps = PropsOf< typeof PROPS >;

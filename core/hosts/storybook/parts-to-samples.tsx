/**
 * Step 6 · Storybook · content · parts → React for the stories, with the primitives' styles and
 * the sample photo.
 */

import '@/components/primitives/button/style.css';
import '@/components/primitives/heading/style.css';
import '@/components/primitives/image/style.css';
import '@/components/primitives/paragraph/style.css';
import { PLACEHOLDER_IMAGE } from '../../../.storybook/placeholder.ts';
import { renderParts as renderPartsWith } from '../../frame/render-parts.tsx';
import type { AnyNodeOf, ResolvedPart } from '../../frame/types.ts';

/**
 * A tree as primitives, with the sample photo.
 *
 * @param nodes A tree, from resolveParts().
 */
export const renderParts = ( nodes: readonly AnyNodeOf< ResolvedPart >[] ) =>
	renderPartsWith( nodes, { imageUrl: PLACEHOLDER_IMAGE } );

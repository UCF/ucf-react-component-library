/**
 * CONTEXT: the Call to Action in WordPress: a variation of the Section, starting gold, with the
 * layout's core blocks inside it.
 * SYNC: listed in the Section's hosts/wp/index.tsx, which registers it.
 */
import { toVariation } from '@/components/layouts/to-blocks';
import { LAYOUT } from '../../layout.ts';

export default toVariation( LAYOUT );

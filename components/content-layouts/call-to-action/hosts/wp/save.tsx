/**
 * What the Call to Action's block stores in a post.
 * SYNC: stored in every post with the block; changing it needs a deprecation in index.tsx.
 */
import { blockSave } from '@/core/hosts/wordpress/block';
import CallToAction from '../../CallToAction.tsx';

export default blockSave( CallToAction );

/**
 * What the Mosaic Grid's block stores in a post.
 * SYNC: stored in every post with the block; changing it needs a deprecation in index.tsx.
 */
import { blockSave } from '@/core/hosts/wordpress/block';
import MosaicGrid from '../../MosaicGrid.tsx';

export default blockSave( MosaicGrid );

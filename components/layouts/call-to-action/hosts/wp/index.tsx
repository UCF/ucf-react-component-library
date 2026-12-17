/** Registers the Call to Action's block: its settings from its port, and its edit and save. */
// WHY imported here: webpack builds the block's stylesheet from what its script imports.
// WHY the Section's too: a Call to Action is a Section's band, on a page that may have no Section.
import '@/components/page-structure/section/style.css';
import '../../style.css';
import { registerBlockType, type BlockConfiguration } from '@wordpress/blocks';

import { blockSettings } from '@/core/hosts/wordpress/block';
import CallToAction from '../../CallToAction.tsx';
import metadata from './block.json';
import edit from './edit.tsx';
import save from './save.tsx';

// UPSTREAM: TypeScript reads block.json's values as plain strings, not WordPress's types.
registerBlockType( metadata as unknown as BlockConfiguration, {
	...blockSettings( CallToAction ),
	edit,
	save,
} );

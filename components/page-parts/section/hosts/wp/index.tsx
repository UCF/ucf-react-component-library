/** Registers the Section's block: its settings from its port, and its edit and save. */
// WHY imported here: webpack builds the block's stylesheet from what its script imports.
import '../../style.css';
import {
	registerBlockType,
	type BlockConfiguration,
	type BlockVariation,
} from '@wordpress/blocks';

import callToAction from '@/components/layouts/call-to-action/hosts/wp/variation';
import { blockSettings } from '@/core/hosts/wordpress/block';
import Section from '../../Section.tsx';
import metadata from './block.json';
import edit from './edit.tsx';
import save from './save.tsx';

const settings = blockSettings( Section );

// UPSTREAM: TypeScript reads block.json's values as plain strings, not WordPress's types.
registerBlockType( metadata as unknown as BlockConfiguration, {
	...settings,
	// SYNC: every layout whose root is a Section (components/layouts/) is one of its variations.
	variations: [
		...( settings.variations ?? [] ),
		callToAction as unknown as BlockVariation,
	],
	edit,
	save,
} );

/**
 * `@ucf/components/call-to-action`. SYNC: docs/architecture.md, "What a component exports".
 */
export {
	default as CallToAction,
	type CallToActionProps,
} from './CallToAction.tsx';

// Its pieces, for a site that builds its own

export { PARTS as CALL_TO_ACTION_PARTS } from './frame/parts.ts';
export { PRESETS as CALL_TO_ACTION_PRESETS } from './frame/presets.ts';

/**
 * The Call to Action in Puck, from its port (core/hosts/puck/config.tsx): its props and a slot.
 * `withTemplate()` starts the slot with its Columns, text and buttons.
 */
import { puckConfig } from '@/core/hosts/puck/config';
import CallToAction from '../../CallToAction.tsx';

const { config, TEMPLATE, withTemplate } = puckConfig( CallToAction );

export default config;
export { TEMPLATE, withTemplate };

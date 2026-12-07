/** The Mosaic Grid in Puck, from its port (core/hosts/puck/config.tsx). */
import { puckConfig } from '@/core/hosts/puck/config';
import MosaicGrid from '../../MosaicGrid.tsx';

const { config, TEMPLATE, withTemplate, withPreset } = puckConfig( MosaicGrid );

export default config;
export { TEMPLATE, withTemplate, withPreset };

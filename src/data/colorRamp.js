import { viridis } from '../util/viridis.js';

export const COLOR_MODES = {
  redshift: {
    label: 'Color by redshift',
    fn: (galaxy, opts) => {
      const z = Math.max(galaxy.z, 1e-5);
      const t = (Math.log10(z) - opts.logMin) / (opts.logMax - opts.logMin);
      return viridis(Math.max(0, Math.min(1, t)));
    },
  },
  structure: {
    label: 'Color by structure membership',
    fn: (galaxy, opts) => opts.structureColors[galaxy.structureId] ?? [0.85, 0.85, 0.85],
  },
  none: {
    label: 'Uniform white',
    fn: () => [0.95, 0.95, 0.95],
  },
};

export const SIZE_MODES = {
  constant: { label: 'Constant size', fn: () => 1.5 },
  luminosity: { label: 'Size by luminosity', fn: (galaxy) => Math.max(0.4, 4 - galaxy.absMag * 0.1) },
};

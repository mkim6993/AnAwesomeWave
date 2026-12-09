/**
 * Wave Effect - Rainbow color cycle with smooth transitions
 *
 * Cycles through red → orange → yellow → green → blue → purple
 * with smooth fading transitions between each color.
 *
 * **Validates: Requirements 7.4**
 */

import type { Instructions } from '../types';

export const waveEffect: Instructions = {
  id: 'wave',
  sequence: [
    {
      id: 'red',
      color: 'red',
      duration: 1000,
      isTransition: true,
    },
    {
      id: 'orange',
      color: 'orange',
      duration: 1000,
      isTransition: true,
    },
    {
      id: 'yellow',
      color: 'yellow',
      duration: 1000,
      isTransition: true,
    },
    {
      id: 'green',
      color: 'green',
      duration: 1000,
      isTransition: true,
    },
    {
      id: 'blue',
      color: 'blue',
      duration: 1000,
      isTransition: true,
    },
    {
      id: 'purple',
      color: 'purple',
      duration: 1000,
      isTransition: true,
    },
  ],
  loop: true,
};

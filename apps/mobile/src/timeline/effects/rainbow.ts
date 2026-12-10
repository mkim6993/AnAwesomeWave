/**
 * Rainbow Effect - Fast neon color cycle with abrupt changes
 *
 * Cycles through neon pink → red → orange → yellow → green → cyan → blue → purple
 * with instant color switches (no transitions). Creates a rapid strobing rainbow effect.
 *
 * **Validates: Requirements 7.4**
 */

import type { Instructions } from '../types';

export const rainbowEffect: Instructions = {
  id: 'rainbow',
  sequence: [
    {
      id: 'neon-pink',
      color: '#FF0080',
      duration: 100,
      isTransition: false,
    },
    {
      id: 'neon-red',
      color: '#FF0000',
      duration: 100,
      isTransition: false,
    },
    {
      id: 'neon-orange',
      color: '#FF8000',
      duration: 100,
      isTransition: false,
    },
    {
      id: 'neon-yellow',
      color: '#FFFF00',
      duration: 100,
      isTransition: false,
    },
    {
      id: 'neon-green',
      color: '#00FF00',
      duration: 100,
      isTransition: false,
    },
    {
      id: 'neon-cyan',
      color: '#00FFFF',
      duration: 100,
      isTransition: false,
    },
    {
      id: 'neon-blue',
      color: '#0080FF',
      duration: 200,
      isTransition: false,
    },
    {
      id: 'neon-purple',
      color: '#8000FF',
      duration: 100,
      isTransition: false,
    },
  ],
  loop: true,
};

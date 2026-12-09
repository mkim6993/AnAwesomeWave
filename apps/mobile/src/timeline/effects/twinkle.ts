/**
 * Twinkle Effect - Random sparkle pattern for audience synchronization
 *
 * Creates a natural twinkling effect where each device holds black for a random
 * duration before fading to white and back to black. The random timing (resolved
 * per-loop iteration) creates a starfield-like effect across the audience.
 *
 * Validates: Requirements 7.1
 */

import type { Instructions } from '../types';

export const twinkleEffect: Instructions = {
  id: 'twinkle',
  sequence: [
    {
      id: 'dark-wait',
      color: 'black',
      duration: { min: 1000, max: 5000 },
      isTransition: false,
    },
    {
      id: 'fade-to-white',
      color: 'white',
      duration: { min: 1000, max: 3000 },
      isTransition: true,
    },
    {
      id: 'fade-to-black',
      color: 'black',
      duration: { min: 1000, max: 3000 },
      isTransition: true,
    },
  ],
  loop: true,
};

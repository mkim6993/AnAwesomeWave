import type { Instructions } from '../types';

export const strobeEffect: Instructions = {
  id: 'strobe',
  sequence: [
    {
      color: 'white',
      duration: 100,
      isTransition: false,
    },
    {
      color: 'black',
      duration: 100,
      isTransition: false,
    },
  ],
  loop: true,
};

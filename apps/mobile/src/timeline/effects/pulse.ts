import type { Instructions } from '../types';

export const pulseEffect: Instructions = {
  id: 'pulse',
  sequence: [
    {
      color: 'red',
      duration: 500,
      isTransition: true,
    },
    {
      color: 'black',
      duration: 500,
      isTransition: true,
    },
  ],
  loop: true,
};

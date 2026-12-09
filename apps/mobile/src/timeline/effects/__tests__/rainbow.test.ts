/**
 * Tests for Rainbow Effect
 *
 * Validates Requirements 7.4
 */

import { rainbowEffect } from '../rainbow';

describe('rainbowEffect', () => {
  it('should have correct id', () => {
    expect(rainbowEffect.id).toBe('rainbow');
  });

  it('should have 8 color blocks', () => {
    expect(rainbowEffect.sequence).toHaveLength(8);
  });

  it('should loop infinitely', () => {
    expect(rainbowEffect.loop).toBe(true);
  });

  it('should have all transitions disabled', () => {
    rainbowEffect.sequence.forEach((block) => {
      expect(block.isTransition).toBe(false);
    });
  });

  it('should have 200ms duration per color', () => {
    rainbowEffect.sequence.forEach((block) => {
      expect(block.duration).toBe(200);
    });
  });

  it('should cycle through neon colors', () => {
    const expectedColors = [
      '#FF0080', // Neon Pink
      '#FF0000', // Neon Red
      '#FF8000', // Neon Orange
      '#FFFF00', // Neon Yellow
      '#00FF00', // Neon Green
      '#00FFFF', // Neon Cyan
      '#0080FF', // Neon Blue
      '#8000FF', // Neon Purple
    ];

    rainbowEffect.sequence.forEach((block, index) => {
      expect(block.color).toBe(expectedColors[index]);
    });
  });

  it('should have unique ids for each block', () => {
    const ids = rainbowEffect.sequence.map((block) => block.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(rainbowEffect.sequence.length);
  });

  it('should use descriptive block ids', () => {
    const expectedIds = [
      'neon-pink',
      'neon-red',
      'neon-orange',
      'neon-yellow',
      'neon-green',
      'neon-cyan',
      'neon-blue',
      'neon-purple',
    ];

    rainbowEffect.sequence.forEach((block, index) => {
      expect(block.id).toBe(expectedIds[index]);
    });
  });
});

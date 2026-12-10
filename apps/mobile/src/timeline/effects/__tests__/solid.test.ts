/**
 * Tests for Solid Color Effect Helper
 *
 * Validates Requirements 7.5
 */

import { createSolidColor } from '../solid';

describe('createSolidColor', () => {
  it('should generate Instructions with correct id format', () => {
    const instructions = createSolidColor('red');
    expect(instructions.id).toBe('solid-red');
  });

  it('should generate single-block sequence', () => {
    const instructions = createSolidColor('blue');
    expect(instructions.sequence).toHaveLength(1);
  });

  it('should set block color to input parameter', () => {
    const color = '#FF0000';
    const instructions = createSolidColor(color);
    expect(instructions.sequence[0].color).toBe(color);
  });

  it('should set duration to Infinity', () => {
    const instructions = createSolidColor('green');
    expect(instructions.sequence[0].duration).toBe(Infinity);
  });

  it('should set isTransition to false', () => {
    const instructions = createSolidColor('yellow');
    expect(instructions.sequence[0].isTransition).toBe(false);
  });

  it('should set loop to false', () => {
    const instructions = createSolidColor('purple');
    expect(instructions.loop).toBe(false);
  });

  it('should handle CSS named colors', () => {
    const instructions = createSolidColor('red');
    expect(instructions.sequence[0].color).toBe('red');
  });

  it('should handle hex colors', () => {
    const instructions = createSolidColor('#0000FF');
    expect(instructions.sequence[0].color).toBe('#0000FF');
  });

  it('should handle rgb colors', () => {
    const instructions = createSolidColor('rgb(255,0,0)');
    expect(instructions.sequence[0].color).toBe('rgb(255,0,0)');
  });

  it('should handle rgba colors', () => {
    const instructions = createSolidColor('rgba(255,0,0,0.5)');
    expect(instructions.sequence[0].color).toBe('rgba(255,0,0,0.5)');
  });

  it('should trigger static block optimization (single non-transition infinite block)', () => {
    const instructions = createSolidColor('white');

    // Static block criteria:
    // - Single block: ✓
    // - isTransition: false ✓
    // - duration: Infinity ✓
    // - loop: false ✓

    expect(instructions.sequence.length).toBe(1);
    expect(instructions.sequence[0].isTransition).toBe(false);
    expect(instructions.sequence[0].duration).toBe(Infinity);
    expect(instructions.loop).toBe(false);
  });
});

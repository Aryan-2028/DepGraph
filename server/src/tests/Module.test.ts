import { describe, expect, it } from 'vitest';
import { InvalidModuleDataError } from '../models/GraphErrors.js';
import { Module } from '../models/Module.js';

describe('Module', () => {
  it('initializes with validated defaults and serializes to DTO', () => {
    const mod = new Module({
      id: 'mod-1',
      projectId: 'proj-1',
      name: '  core-types  ',
      description: ' Shared TypeScript definitions ',
      duration: 4,
    });

    expect(mod.id).toBe('mod-1');
    expect(mod.name).toBe('core-types');
    expect(mod.description).toBe('Shared TypeScript definitions');
    expect(mod.duration).toBe(4);
    expect(mod.status).toBe('pending');
    expect(mod.position).toEqual({ x: 0, y: 0 });

    const dto = mod.toJSON();
    expect(dto.id).toBe('mod-1');
    expect(dto.name).toBe('core-types');
  });

  it('rejects empty name or negative/non-finite duration', () => {
    expect(
      () => new Module({ id: 'a', projectId: 'p', name: '   ', duration: 1 })
    ).toThrow(InvalidModuleDataError);

    expect(
      () => new Module({ id: 'a', projectId: 'p', name: 'valid', duration: -2 })
    ).toThrow(InvalidModuleDataError);

    expect(
      () => new Module({ id: 'a', projectId: 'p', name: 'valid', duration: Number.NaN })
    ).toThrow(InvalidModuleDataError);
  });

  it('applies atomic updates without leaving partial mutations on validation failure', () => {
    const mod = new Module({
      id: 'a',
      projectId: 'p',
      name: 'original',
      duration: 5,
    });

    expect(() =>
      mod.update({ name: 'updated', duration: -10 })
    ).toThrow(InvalidModuleDataError);

    expect(mod.name).toBe('original');
    expect(mod.duration).toBe(5);
  });
});

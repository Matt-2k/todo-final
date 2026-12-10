import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DIFICULTADES, DIFICULTAD_POR_DEFECTO } from '../src/domain/Difficulty';
import { InvalidTransitionError, TaskValidationError } from '../src/domain/errors';
import { buscarEstado, ESTADOS } from '../src/domain/TaskStatus';
import { crearFabrica } from './helpers/doubles';

const estado = (codigo: string) => buscarEstado(codigo)!;

describe('Difficulty (polimorfismo)', () => {
  it('muestra estrellas según el nivel y sólo Difícil es alta', () => {
    assert.deepEqual(DIFICULTADES.map((d) => d.estrellas), ['★☆☆', '★★☆', '★★★']);
    assert.deepEqual(DIFICULTADES.map((d) => d.esAlta), [false, false, true]);
  });
});

describe('TaskStatus (patrón State)', () => {
  it('sólo Pendiente y En curso son activos', () => {
    assert.deepEqual(ESTADOS.map((e) => e.esActivo), [true, true, false, false]);
  });
  it('define transiciones permitidas', () => {
    assert.equal(estado('PENDING').puedePasarA(estado('IN-PROGRESS')), true);
    assert.equal(estado('FINISHED').puedePasarA(estado('PENDING')), false);
    assert.equal(estado('CANCELED').puedePasarA(estado('PENDING')), true);
  });
});

describe('Task y TaskFactory', () => {
  it('crea con valores por defecto: Pendiente, Fácil, fecha de creación automática', () => {
    const { fabrica, reloj } = crearFabrica();
    const t = fabrica.crear({ titulo: '  Estudiar  ' });
    assert.equal(t.titulo, 'Estudiar');
    assert.equal(t.estado.codigo, 'PENDING');
    assert.equal(t.dificultad, DIFICULTAD_POR_DEFECTO);
    assert.deepEqual(t.creacion, reloj.ahora());
    assert.deepEqual(t.ultimaEdicion, t.creacion);
    assert.equal(t.id, 't1');
  });

  it('rechaza título vacío, título largo y descripción larga', () => {
    const { fabrica } = crearFabrica();
    assert.throws(() => fabrica.crear({ titulo: '   ' }), TaskValidationError);
    assert.throws(() => fabrica.crear({ titulo: 'x'.repeat(101) }), TaskValidationError);
    assert.throws(() => fabrica.crear({ titulo: 'ok', descripcion: 'x'.repeat(501) }), TaskValidationError);
    assert.doesNotThrow(() => fabrica.crear({ titulo: 'x'.repeat(100), descripcion: 'x'.repeat(500) }));
  });

  it('es inmutable: editar devuelve otra tarea y deja la original intacta', () => {
    const { fabrica, reloj } = crearFabrica();
    const original = fabrica.crear({ titulo: 'A' });
    reloj.avanzarDias(1);
    const editada = original.editar({ titulo: 'B' }, reloj.ahora());
    assert.equal(original.titulo, 'A');
    assert.equal(editada.titulo, 'B');
    assert.equal(editada.id, original.id);
    assert.deepEqual(editada.creacion, original.creacion);
    assert.ok(editada.ultimaEdicion > original.ultimaEdicion);
    assert.ok(Object.isFrozen(original));
  });

  it('ignora cambios con valor undefined', () => {
    const { fabrica, reloj } = crearFabrica();
    const t = fabrica.crear({ titulo: 'A' });
    assert.equal(t.editar({ titulo: undefined }, reloj.ahora()).titulo, 'A');
  });

  it('valida las transiciones de estado', () => {
    const { fabrica, reloj } = crearFabrica();
    const t = fabrica.crear({ titulo: 'A' });
    const terminada = t.cambiarEstado(estado('FINISHED'), reloj.ahora());
    assert.equal(terminada.estado.codigo, 'FINISHED');
    assert.throws(() => terminada.cambiarEstado(estado('PENDING'), reloj.ahora()), InvalidTransitionError);
  });

  it('estaVencida: sólo si está activa y el vencimiento ya pasó', () => {
    const { fabrica, reloj } = crearFabrica();
    const ayer = new Date(reloj.ahora().getTime() - 86_400_000);
    const vencida = fabrica.crear({ titulo: 'A', vencimiento: ayer });
    assert.equal(vencida.estaVencida(reloj.ahora()), true);
    const terminada = vencida.cambiarEstado(estado('FINISHED'), reloj.ahora());
    assert.equal(terminada.estaVencida(reloj.ahora()), false);
    assert.equal(fabrica.crear({ titulo: 'B' }).estaVencida(reloj.ahora()), false);
  });

  it('eliminación lógica y restauración', () => {
    const { fabrica, reloj } = crearFabrica();
    const t = fabrica.crear({ titulo: 'A' });
    const eliminada = t.eliminar(reloj.ahora());
    assert.equal(eliminada.estaEliminada, true);
    assert.equal(eliminada.restaurar(reloj.ahora()).estaEliminada, false);
  });

  it('relacionar no duplica ni permite relacionar consigo misma', () => {
    const { fabrica, reloj } = crearFabrica();
    const t = fabrica.crear({ titulo: 'A' });
    const r = t.relacionarCon('x', reloj.ahora()).relacionarCon('x', reloj.ahora());
    assert.deepEqual(r.relacionadas, ['x']);
    assert.throws(() => t.relacionarCon(t.id, reloj.ahora()), TaskValidationError);
    assert.deepEqual(r.quitarRelacionCon('x', reloj.ahora()).relacionadas, []);
  });

  it('toData y reconstruir son inversas', () => {
    const { fabrica } = crearFabrica();
    const t = fabrica.crear({ titulo: 'A', descripcion: 'd', vencimiento: new Date(2027, 0, 1), dificultad: DIFICULTADES[2]! });
    assert.deepEqual(fabrica.reconstruir(t.toData()).toData(), t.toData());
  });

  it('reconstruye el formato original de la cátedra (sin id ni relacionadas)', () => {
    const { fabrica } = crearFabrica();
    const t = fabrica.reconstruir({
      titulo: 'Vieja', descripcion: null, estado: 'IN-PROGRESS', creacion: '2026-01-01T10:00:00Z',
      ultimaEdicion: null, vencimiento: null, dificultad: 2,
    });
    assert.equal(t.id, 't1');
    assert.equal(t.estado.codigo, 'IN-PROGRESS');
    assert.deepEqual(t.ultimaEdicion, t.creacion);
    assert.deepEqual(t.relacionadas, []);
  });

  it('rechaza datos mal formados al reconstruir', () => {
    const { fabrica } = crearFabrica();
    const base = { titulo: 'x', estado: 'PENDING', creacion: '2026-01-01T10:00:00Z', dificultad: 1 };
    assert.throws(() => fabrica.reconstruir(null), TaskValidationError);
    assert.throws(() => fabrica.reconstruir({ ...base, estado: 'HECHO' }), TaskValidationError);
    assert.throws(() => fabrica.reconstruir({ ...base, dificultad: 9 }), TaskValidationError);
    assert.throws(() => fabrica.reconstruir({ ...base, creacion: 'ayer' }), TaskValidationError);
    assert.throws(() => fabrica.reconstruir({ ...base, vencimiento: 'mañana' }), TaskValidationError);
    assert.throws(() => fabrica.reconstruir({ ...base, titulo: undefined }), TaskValidationError);
  });
});

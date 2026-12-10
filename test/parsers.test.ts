import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  parsearEdicion, parsearEnteroEnRango, parsearFecha, parsearOpcion, parsearTitulo,
} from '../src/cli/parsers';
import { formatearFecha } from '../src/cli/formatters';

describe('parsers de entrada', () => {
  it('opción: acepta sólo las válidas, sin distinguir mayúsculas', () => {
    assert.deepEqual(parsearOpcion(' E ', ['e', '0']), { ok: true, valor: 'e' });
    assert.equal(parsearOpcion('9', ['1', '0']).ok, false);
    assert.equal(parsearOpcion('', ['1']).ok, false);
  });
  it('entero en rango', () => {
    assert.equal(parsearEnteroEnRango('3', 1, 3).ok, true);
    for (const malo of ['0', '4', 'abc', '-1', '1.5', '']) assert.equal(parsearEnteroEnRango(malo, 1, 3).ok, false, malo);
  });
  it('título: obligatorio y de hasta 100 caracteres', () => {
    assert.equal(parsearTitulo('   ').ok, false);
    assert.equal(parsearTitulo('x'.repeat(101)).ok, false);
    assert.deepEqual(parsearTitulo('  Hola '), { ok: true, valor: 'Hola' });
  });
  it('fecha: acepta DD/MM/AAAA con o sin hora', () => {
    const r = parsearFecha('05/03/2027 14:30');
    assert.ok(r.ok);
    if (r.ok) assert.equal(formatearFecha(r.valor), '05/03/2027 14:30');
    assert.equal(parsearFecha('5/3/2027').ok, true);
  });
  it('fecha: rechaza formatos raros y fechas imposibles', () => {
    for (const mala of ['2027-03-05', '31/02/2027', '32/01/2027', '10/13/2027', '10/10/2027 25:00', 'mañana', '']) {
      assert.equal(parsearFecha(mala).ok, false, mala);
    }
  });
  it('edición: vacío conserva, espacios vacían, texto cambia', () => {
    assert.deepEqual(parsearEdicion('', parsearTitulo), { ok: true, valor: { tipo: 'conservar' } });
    assert.deepEqual(parsearEdicion('  ', parsearTitulo), { ok: true, valor: { tipo: 'vaciar' } });
    assert.deepEqual(parsearEdicion('Nuevo', parsearTitulo), { ok: true, valor: { tipo: 'nuevo', valor: 'Nuevo' } });
    assert.equal(parsearEdicion('x'.repeat(200), parsearTitulo).ok, false);
  });
});

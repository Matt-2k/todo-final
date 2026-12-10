import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DIFICULTADES } from '../src/domain/Difficulty';
import { buscarEstado } from '../src/domain/TaskStatus';
import { compose, curry2, pipe } from '../src/functional/combinators';
import {
  agregarTarea, conEstado, conTituloQueContiene, listado, ordenarDescendente, ordenarPor, porDificultad,
  porTitulo, porVencimiento, reemplazarTarea, vencidas, vigentes,
} from '../src/functional/taskQueries';
import { calcularEstadisticas, porcentaje } from '../src/functional/taskStats';
import { crearFabrica } from './helpers/doubles';

const escenario = () => {
  const { fabrica, reloj } = crearFabrica();
  const dia = 86_400_000;
  const ahora = reloj.ahora().getTime();
  const a = fabrica.crear({ titulo: 'Árbol de decisión', dificultad: DIFICULTADES[2]!, vencimiento: new Date(ahora - dia) });
  const b = fabrica.crear({ titulo: 'banco de datos', dificultad: DIFICULTADES[0]!, vencimiento: new Date(ahora + dia) });
  const c = fabrica.crear({ titulo: 'Cálculo', dificultad: DIFICULTADES[1]! });
  const d = fabrica.crear({ titulo: 'Zebra', dificultad: DIFICULTADES[0]! })
    .cambiarEstado(buscarEstado('FINISHED')!, reloj.ahora());
  const e = fabrica.crear({ titulo: 'Eliminada' }).eliminar(reloj.ahora());
  return { tareas: [a, b, c, d, e] as const, reloj, a, b, c, d, e };
};

describe('combinadores', () => {
  it('pipe aplica de izquierda a derecha y compose de derecha a izquierda', () => {
    const sumar1 = (n: number) => n + 1;
    const doble = (n: number) => n * 2;
    assert.equal(pipe(sumar1, doble)(3), 8);
    assert.equal(compose(sumar1, doble)(3), 7);
  });
  it('curry2 permite aplicación parcial', () => {
    const sumar = curry2((a: number, b: number) => a + b);
    assert.equal(sumar(2)(3), 5);
  });
});

describe('consultas funcionales', () => {
  it('vigentes excluye eliminadas', () => {
    const { tareas } = escenario();
    assert.equal(vigentes(tareas).length, 4);
  });
  it('conEstado filtra por estado', () => {
    const { tareas } = escenario();
    assert.equal(conEstado('FINISHED')(tareas).length, 1);
  });
  it('búsqueda por título ignora mayúsculas y tildes', () => {
    const { tareas } = escenario();
    assert.deepEqual(conTituloQueContiene('ARBOL')(tareas).map((t) => t.titulo), ['Árbol de decisión']);
    assert.equal(conTituloQueContiene('xyz')(tareas).length, 0);
  });
  it('ordena por título sin distinguir tildes ni mayúsculas', () => {
    const { tareas } = escenario();
    assert.deepEqual(ordenarPor(porTitulo)(vigentes(tareas)).map((t) => t.titulo),
      ['Árbol de decisión', 'banco de datos', 'Cálculo', 'Zebra']);
  });
  it('ordena por vencimiento dejando al final las que no tienen', () => {
    const { tareas } = escenario();
    const orden = ordenarPor(porVencimiento)(vigentes(tareas)).map((t) => t.titulo);
    assert.deepEqual(orden.slice(0, 2), ['Árbol de decisión', 'banco de datos']);
  });
  it('ordena por dificultad y en forma descendente', () => {
    const { tareas } = escenario();
    assert.equal(ordenarPor(porDificultad)(tareas)[0]!.dificultad.valor, 1);
    assert.equal(ordenarDescendente(porDificultad)(tareas)[0]!.dificultad.valor, 3);
  });
  it('no modifica la lista original', () => {
    const { tareas } = escenario();
    const copia = [...tareas];
    ordenarPor(porTitulo)(tareas);
    agregarTarea(tareas, tareas[0]!);
    assert.deepEqual(tareas, copia);
  });
  it('agregar y reemplazar devuelven listas nuevas', () => {
    const { tareas, reloj, b } = escenario();
    const editada = b.editar({ titulo: 'Nuevo' }, reloj.ahora());
    const lista = reemplazarTarea(tareas, editada);
    assert.equal(lista.length, tareas.length);
    assert.equal(lista[1]!.titulo, 'Nuevo');
    assert.equal(tareas[1]!.titulo, 'banco de datos');
    assert.equal(agregarTarea(tareas, b).length, tareas.length + 1);
  });
  it('vencidas considera sólo tareas activas con vencimiento pasado', () => {
    const { tareas, reloj, a } = escenario();
    assert.deepEqual(vencidas(reloj.ahora())(tareas), [a]);
  });
  it('listado compone vigentes + filtro + orden', () => {
    const { tareas } = escenario();
    assert.deepEqual(listado('PENDING', porTitulo)(tareas).map((t) => t.titulo),
      ['Árbol de decisión', 'banco de datos', 'Cálculo']);
    assert.equal(listado(undefined, porTitulo)(tareas).length, 4);
  });
});

describe('estadísticas', () => {
  it('calcula total, cantidades y porcentajes (sin contar eliminadas)', () => {
    const { tareas } = escenario();
    const e = calcularEstadisticas(tareas);
    assert.equal(e.total, 4);
    assert.deepEqual(e.porEstado.map((x) => x.cantidad), [3, 0, 1, 0]);
    assert.deepEqual(e.porEstado.map((x) => x.porcentaje), [75, 0, 25, 0]);
    assert.deepEqual(e.porDificultad.map((x) => x.cantidad), [2, 1, 1]);
    assert.ok(Object.isFrozen(e));
  });
  it('con lista vacía no divide por cero', () => {
    const e = calcularEstadisticas([]);
    assert.equal(e.total, 0);
    assert.ok(e.porEstado.every((x) => x.porcentaje === 0));
    assert.equal(porcentaje(1, 3), 33.3);
  });
});

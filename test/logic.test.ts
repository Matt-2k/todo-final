import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DIFICULTADES } from '../src/domain/Difficulty';
import { buscarEstado } from '../src/domain/TaskStatus';
import {
  construirBase, consultarPrioridadAlta, consultarRelacionadas, consultarRelacionadasIndirectas, consultarVencidas,
} from '../src/logic/taskKnowledgeBase';
import { crearFabrica } from './helpers/doubles';

const DIA = 86_400_000;

describe('base de conocimiento lógica (LogicJS)', () => {
  const armar = () => {
    const { fabrica, reloj } = crearFabrica();
    const ahora = reloj.ahora();
    const t = (titulo: string, extra = {}) => fabrica.crear({ titulo, ...extra });
    const vencida = t('vencida', { vencimiento: new Date(ahora.getTime() - DIA) });          // t1
    const pronto = t('pronto', { vencimiento: new Date(ahora.getTime() + 2 * DIA) });        // t2
    const lejos = t('lejos', { vencimiento: new Date(ahora.getTime() + 30 * DIA) });         // t3
    const dificil = t('dificil', { dificultad: DIFICULTADES[2]! });                          // t4
    const facil = t('facil');                                                                // t5
    const terminada = t('terminada-dificil', { dificultad: DIFICULTADES[2]! })               // t6
      .cambiarEstado(buscarEstado('FINISHED')!, ahora);
    const eliminada = t('eliminada-dificil', { dificultad: DIFICULTADES[2]! }).eliminar(ahora); // t7
    return { ahora, todas: [vencida, pronto, lejos, dificil, facil, terminada, eliminada] };
  };

  it('prioridad alta: activa y (vencida o vence pronto o difícil)', () => {
    const { ahora, todas } = armar();
    const ids = consultarPrioridadAlta(construirBase(todas, ahora));
    assert.deepEqual([...ids].sort(), ['t1', 't2', 't4']);
  });

  it('las terminadas y las eliminadas nunca son prioridad alta', () => {
    const { ahora, todas } = armar();
    const ids = consultarPrioridadAlta(construirBase(todas, ahora));
    assert.ok(!ids.includes('t6') && !ids.includes('t7'));
  });

  it('vencidas', () => {
    const { ahora, todas } = armar();
    assert.deepEqual(consultarVencidas(construirBase(todas, ahora)), ['t1']);
  });

  it('con una lista vacía no hay resultados (y no falla)', () => {
    const base = construirBase([], new Date());
    assert.deepEqual(consultarPrioridadAlta(base), []);
    assert.deepEqual(consultarRelacionadas(base, 'x'), []);
  });

  describe('relaciones', () => {
    const grafo = () => {
      const { fabrica, reloj } = crearFabrica();
      const ahora = reloj.ahora();
      const [a, b, c, d, e] = ['A', 'B', 'C', 'D', 'E'].map((x) => fabrica.crear({ titulo: x })) as [any, any, any, any, any];
      // A -> B, C -> B, C -> D ; E aislada
      const lista = [a.relacionarCon('t2', ahora), b, c.relacionarCon('t2', ahora).relacionarCon('t4', ahora), d, e];
      return { ahora, lista };
    };

    it('es simétrica: si A→B, entonces B está relacionada con A', () => {
      const { ahora, lista } = grafo();
      const base = construirBase(lista, ahora);
      assert.deepEqual(consultarRelacionadas(base, 't1'), ['t2']);
      assert.deepEqual([...consultarRelacionadas(base, 't2')].sort(), ['t1', 't3']);
    });

    it('una tarea sin relaciones no tiene relacionadas', () => {
      const { ahora, lista } = grafo();
      assert.deepEqual(consultarRelacionadas(construirBase(lista, ahora), 't5'), []);
    });

    it('relaciones indirectas con recursión acotada por número de saltos', () => {
      const { ahora, lista } = grafo();
      const base = construirBase(lista, ahora);
      assert.deepEqual([...consultarRelacionadasIndirectas(base, 't1', 1)].sort(), ['t2']);
      assert.deepEqual([...consultarRelacionadasIndirectas(base, 't1', 2)].sort(), ['t2', 't3']);
      assert.deepEqual([...consultarRelacionadasIndirectas(base, 't1', 3)].sort(), ['t2', 't3', 't4']);
      assert.deepEqual(consultarRelacionadasIndirectas(base, 't1', 0), []);
    });

    it('ignora relaciones con tareas eliminadas', () => {
      const { ahora, lista } = grafo();
      const sinB = lista.map((t) => (t.id === 't2' ? t.eliminar(ahora) : t));
      assert.deepEqual(consultarRelacionadas(construirBase(sinB, ahora), 't1'), []);
    });

    it('soporta ciclos sin colgarse', () => {
      const { fabrica, reloj } = crearFabrica();
      const ahora = reloj.ahora();
      const a = fabrica.crear({ titulo: 'A' }).relacionarCon('t2', ahora);
      const b = fabrica.crear({ titulo: 'B' }).relacionarCon('t1', ahora);
      const base = construirBase([a, b], ahora);
      assert.deepEqual(consultarRelacionadasIndirectas(base, 't1', 3), ['t2']);
    });
  });
});

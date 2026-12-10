import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { TaskService } from '../src/application/TaskService';
import { Contexto } from '../src/cli/contexto';
import { menuPrincipal } from '../src/cli/menus/principal';
import { DIFICULTADES } from '../src/domain/Difficulty';
import { TaskFactory } from '../src/domain/TaskFactory';
import { JsonFileTaskRepository } from '../src/infra/JsonFileTaskRepository';
import { ConsolaGuionada, IdsSecuenciales, RelojFijo } from './helpers/doubles';

/**
 * Pruebas de punta a punta: se "teclea" un guion en los menús reales,
 * sobre un archivo JSON real (en una carpeta temporal).
 */
describe('CLI de punta a punta', () => {
  let carpeta: string;
  let ruta: string;
  beforeEach(async () => {
    carpeta = await fs.mkdtemp(join(tmpdir(), 'e2e-'));
    ruta = join(carpeta, 'tareas.json');
  });
  afterEach(async () => { await fs.rm(carpeta, { recursive: true, force: true }); });

  /** Arma la app con tareas iniciales y corre el guion de teclas. */
  const correr = async (guion: string[], inicial: Array<{ titulo: string; extra?: object }> = []) => {
    const reloj = new RelojFijo();
    const fabrica = new TaskFactory(reloj, new IdsSecuenciales());
    const repositorio = new JsonFileTaskRepository(ruta, fabrica);
    await repositorio.guardar(inicial.map((i) => fabrica.crear({ titulo: i.titulo, ...i.extra })));
    const servicio = new TaskService(repositorio, fabrica, reloj);
    await servicio.iniciar();
    const consola = new ConsolaGuionada([...guion]);
    const ctx: Contexto = { consola, servicio, reloj };
    await menuPrincipal(ctx);
    return { consola, servicio, guardado: JSON.parse(await fs.readFile(ruta, 'utf8')) as any[] };
  };

  const iniciales = [
    { titulo: 'Estudiar HTML y CSS' },
    { titulo: 'Aprender SQL', extra: { dificultad: DIFICULTADES[2] } },
  ];

  it('Path 1: ver todas, elegir la tarea 1 y editarla', async () => {
    const { consola, guardado } = await correr(
      ['1', '1', '3', '1', 'e', 'Estudiar HTML5', '', '', '', '', '0', '0', '0'], iniciales,
    );
    assert.match(consola.texto, /Tarea guardada/);
    assert.equal(guardado[0].titulo, 'Estudiar HTML5');
    assert.equal(guardado[0].descripcion, null);
  });

  it('Path 2: buscar "HTML", ver la tarea y editarla (cambiando estado y dificultad)', async () => {
    const { guardado } = await correr(
      ['2', 'html', '1', 'e', '', '', '2', '', '1', '0', '0', '0'], iniciales,
    );
    assert.equal(guardado[0].dificultad, 2);
    assert.equal(guardado[0].estado, 'IN-PROGRESS');
  });

  it('Path 3: buscar algo inexistente avisa y vuelve al menú principal', async () => {
    const { consola } = await correr(['2', 'TypeScript', '0'], iniciales);
    assert.match(consola.texto, /No se encontraron tareas/);
  });

  it('Path 4: agregar una tarea completando el formulario y persistirla', async () => {
    const { consola, guardado } = await correr(
      ['3', 'Nueva tarea', 'Una descripción', '', '3', '10/12/2026', '0'], [],
    );
    assert.match(consola.texto, /guardada/);
    assert.equal(guardado.length, 1);
    assert.equal(guardado[0].titulo, 'Nueva tarea');
    assert.equal(guardado[0].estado, 'PENDING');
    assert.equal(guardado[0].dificultad, 3);
    assert.ok(guardado[0].vencimiento.startsWith('2026-12-10') || guardado[0].vencimiento.startsWith('2026-12-11'));
    assert.match(guardado[0].id, /^t\d+$/);
  });

  it('valida entradas: opciones inválidas se rechazan y se vuelve a preguntar', async () => {
    const { consola } = await correr(['9', 'hola', '', '0'], iniciales);
    assert.equal(consola.texto.match(/Opción inválida/g)?.length, 3);
  });

  it('valida el formulario de alta: título vacío, dificultad y fecha inválidas', async () => {
    const { consola, guardado } = await correr(
      ['3', '', 'Tarea', '', '', '8', '2', '31/02/2027', '12/12/2027', '0'], [],
    );
    assert.match(consola.texto, /Título inválido/);
    assert.match(consola.texto, /Esa fecha no existe/);
    assert.equal(guardado[0].dificultad, 2);
  });

  it('eliminar una tarea es lógico: desaparece de la vista pero queda en el archivo', async () => {
    const { servicio, guardado } = await correr(['1', '1', '3', '1', 'x', 's', '0', '0'], iniciales);
    assert.equal(servicio.listar().length, 1);
    assert.equal(guardado.length, 2);
    assert.notEqual(guardado[0].eliminadaEn, null);
  });

  it('cancelar la eliminación no borra nada', async () => {
    const { servicio } = await correr(['1', '1', '3', '1', 'x', 'n', '0', '0', '0'], iniciales);
    assert.equal(servicio.listar().length, 2);
  });

  it('muestra estadísticas', async () => {
    const { consola } = await correr(['4', '0'], iniciales);
    assert.match(consola.texto, /Total de tareas: 2/);
    assert.match(consola.texto, /Pendiente\s+2\s+100\.0%/);
  });

  it('consulta de prioridad alta lista las difíciles activas', async () => {
    const { consola } = await correr(['5', '1', '0', '0', '0'], iniciales);
    assert.match(consola.texto, /Aprender SQL/);
    assert.doesNotMatch(consola.texto.split('PRIORIDAD ALTA')[1] ?? '', /Estudiar HTML/);
  });

  it('relacionar tareas desde el detalle y consultarlas', async () => {
    const { servicio, consola } = await correr(
      ['1', '1', '3', '1', 'r', '1', '1', '0', '0', '0', '0'], iniciales,
    );
    // Se relacionó la tarea 1 con la única candidata (la 2)
    assert.deepEqual(servicio.relacionadasDe('t1').map((t) => t.id), ['t2']);
    assert.deepEqual(servicio.relacionadasDe('t2').map((t) => t.id), ['t1']);
    assert.match(consola.texto, /Relación guardada/);
  });

  it('un error al guardar se informa y no deja la lista inconsistente', async () => {
    const reloj = new RelojFijo();
    const fabrica = new TaskFactory(reloj, new IdsSecuenciales());
    const repoRoto = new JsonFileTaskRepository(join(carpeta, 'nada', 'x.json'), fabrica);
    const servicio = new TaskService(repoRoto, fabrica, reloj);
    const consola = new ConsolaGuionada(['3', 'Tarea', '', '', '', '', '0']);
    await menuPrincipal({ consola, servicio, reloj });
    assert.match(consola.texto, /No se pudo guardar/);
    assert.equal(servicio.listar().length, 0);
  });
});

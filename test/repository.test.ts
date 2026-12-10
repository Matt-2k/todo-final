import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { RepositoryError } from '../src/domain/errors';
import { JsonFileTaskRepository } from '../src/infra/JsonFileTaskRepository';
import { crearFabrica } from './helpers/doubles';

describe('JsonFileTaskRepository', () => {
  let carpeta: string;
  let ruta: string;
  beforeEach(async () => {
    carpeta = await fs.mkdtemp(join(tmpdir(), 'tareas-'));
    ruta = join(carpeta, 'tareas.json');
  });
  afterEach(async () => { await fs.rm(carpeta, { recursive: true, force: true }); });

  it('si el archivo no existe, arranca con lista vacía', async () => {
    const { fabrica } = crearFabrica();
    const r = await new JsonFileTaskRepository(ruta, fabrica).cargar();
    assert.deepEqual(r, { tareas: [], invalidas: [] });
  });

  it('guarda y vuelve a leer las mismas tareas (ida y vuelta)', async () => {
    const { fabrica } = crearFabrica();
    const repo = new JsonFileTaskRepository(ruta, fabrica);
    const tareas = [fabrica.crear({ titulo: 'Uno', descripcion: 'd' }), fabrica.crear({ titulo: 'Dos' })];
    await repo.guardar(tareas);
    const leidas = await repo.cargar();
    assert.deepEqual(leidas.tareas.map((t) => t.toData()), tareas.map((t) => t.toData()));
    assert.equal((await fs.readdir(carpeta)).includes('tareas.json.tmp'), false);
  });

  it('conserva null en los campos opcionales vacíos', async () => {
    const { fabrica } = crearFabrica();
    const repo = new JsonFileTaskRepository(ruta, fabrica);
    await repo.guardar([fabrica.crear({ titulo: 'Uno' })]);
    const [guardada] = JSON.parse(await fs.readFile(ruta, 'utf8'));
    assert.equal(guardada.descripcion, null);
    assert.equal(guardada.vencimiento, null);
  });

  it('carga las válidas, informa las inválidas y las resguarda aparte', async () => {
    const { fabrica } = crearFabrica();
    const buenas = { titulo: 'ok', estado: 'PENDING', creacion: '2026-01-01T00:00:00Z', dificultad: 1 };
    const mala = { titulo: '', estado: 'XXX', creacion: 'nunca', dificultad: 7 };
    await fs.writeFile(ruta, JSON.stringify([buenas, mala, 5]));
    const r = await new JsonFileTaskRepository(ruta, fabrica).cargar();
    assert.equal(r.tareas.length, 1);
    assert.deepEqual(r.invalidas.map((i) => i.indice), [1, 2]);
    const resguardo = JSON.parse(await fs.readFile(`${ruta}.invalidas.json`, 'utf8'));
    assert.equal(resguardo.length, 2);
  });

  it('lanza RepositoryError si el JSON está roto o no es una lista', async () => {
    const { fabrica } = crearFabrica();
    const repo = new JsonFileTaskRepository(ruta, fabrica);
    await fs.writeFile(ruta, '{ esto no es json');
    await assert.rejects(repo.cargar(), RepositoryError);
    await fs.writeFile(ruta, '{"a":1}');
    await assert.rejects(repo.cargar(), RepositoryError);
  });

  it('lanza RepositoryError si no se puede escribir', async () => {
    const { fabrica } = crearFabrica();
    const repo = new JsonFileTaskRepository(join(carpeta, 'no-existe', 'x.json'), fabrica);
    await assert.rejects(repo.guardar([]), RepositoryError);
  });
});

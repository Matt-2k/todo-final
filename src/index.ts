import { resolve } from 'node:path';
import { TaskService } from './application/TaskService';
import { RepositoryError } from './domain/errors';
import { TaskFactory } from './domain/TaskFactory';
import { ConsolaReadline, EntradaCerradaError } from './cli/Consola';
import { menuPrincipal } from './cli/menus/principal';
import { JsonFileTaskRepository } from './infra/JsonFileTaskRepository';
import { SystemClock, UuidGenerator } from './infra/systemPorts';

/**
 * Raíz de composición: el único lugar donde se crean los objetos concretos y
 * se conectan entre sí. El resto del programa sólo conoce interfaces.
 */
async function main(): Promise<void> {
  const rutaArchivo = resolve(process.argv[2] ?? process.env['TAREAS_PATH'] ?? 'data/tasks.json');
  const reloj = new SystemClock();
  const fabrica = new TaskFactory(reloj, new UuidGenerator());
  const repositorio = new JsonFileTaskRepository(rutaArchivo, fabrica);
  const servicio = new TaskService(repositorio, fabrica, reloj);
  const consola = new ConsolaReadline();

  try {
    const carga = await servicio.iniciar();
    consola.escribir(`\nSe cargaron ${carga.tareas.length} tareas desde ${rutaArchivo}.`);
    if (carga.invalidas.length > 0) {
      consola.escribir(`⚠ Se descartaron ${carga.invalidas.length} tareas inválidas (se resguardaron en ${rutaArchivo}.invalidas.json):`);
      carga.invalidas.forEach((i) => consola.escribir(`   - elemento ${i.indice}: ${i.motivo}`));
    }
    await menuPrincipal({ consola, servicio, reloj });
  } catch (error) {
    if (error instanceof EntradaCerradaError) consola.escribir('\n(Entrada cerrada, hasta luego)');
    else if (error instanceof RepositoryError) {
      consola.escribir(`✖ ${error.message}`);
      process.exitCode = 1;
    } else throw error;
  } finally {
    consola.cerrar();
  }
}

void main();

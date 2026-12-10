import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/** Lee recursivamente los .ts de una carpeta. */
const leerFuentes = (carpeta: string): Array<{ archivo: string; texto: string }> =>
  readdirSync(carpeta, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? leerFuentes(join(carpeta, e.name))
      : e.name.endsWith('.ts') && !e.name.endsWith('.d.ts')
        ? [{ archivo: join(carpeta, e.name), texto: readFileSync(join(carpeta, e.name), 'utf8') }]
        : [],
  );

/** Quita comentarios para no confundir una palabra en un comentario con código. */
const sinComentarios = (t: string): string => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

describe('reglas de arquitectura (se verifican automáticamente)', () => {
  it('el núcleo funcional, lógico y de dominio no usa bucles ni var', () => {
    const fuentes = ['src/functional', 'src/logic', 'src/domain'].flatMap(leerFuentes);
    assert.ok(fuentes.length > 5);
    fuentes.forEach(({ archivo, texto }) => {
      const codigo = sinComentarios(texto);
      assert.doesNotMatch(codigo, /\b(for|while|do)\s*[({]/, `bucle en ${archivo}`);
      assert.doesNotMatch(codigo, /\bvar\s/, `var en ${archivo}`);
    });
  });

  it('el núcleo no importa nada de la capa de presentación ni de infraestructura', () => {
    ['src/functional', 'src/logic', 'src/domain'].flatMap(leerFuentes).forEach(({ archivo, texto }) => {
      assert.doesNotMatch(texto, /from '\.\.\/(cli|infra|application)/, `dependencia prohibida en ${archivo}`);
      assert.doesNotMatch(texto, /console\.|process\./, `I/O en el núcleo: ${archivo}`);
    });
  });

  it('cada clase está en su propio archivo (una clase por archivo, salvo las jerarquías)', () => {
    const permitidos = new Set(['Difficulty.ts', 'TaskStatus.ts', 'errors.ts', 'Consola.ts', 'systemPorts.ts']);
    leerFuentes('src').forEach(({ archivo, texto }) => {
      const nombre = archivo.split('/').pop() as string;
      const clases = (texto.match(/^(export )?(abstract )?class /gm) ?? []).length;
      assert.ok(clases <= 1 || permitidos.has(nombre), `${nombre} define ${clases} clases`);
    });
  });
});

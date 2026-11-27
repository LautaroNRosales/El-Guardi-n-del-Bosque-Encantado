// Simulación de la IA del guardián: percepción, FSM y captura.

import { describe, expect, it } from 'vitest';
import { Grid } from '../src/grid';
import { Guardian } from '../src/guardian';
import { Player } from '../src/player';
import type { WaypointGraph } from '../src/types';

function makeWorld(withWall: boolean) {
  const grid = new Grid(9, 9, 'grass');
  if (withWall) {
    for (let y = 0; y < 9; y++) grid.set(4, y, 'tree');
  }
  const graph: WaypointGraph = {
    nodes: [
      { x: 0, y: 4 },
      { x: 8, y: 4 },
    ],
    edges: new Map(),
    patrol: [0, 1],
  };
  const guardian = new Guardian(grid, graph);
  // Mirando hacia el jugador (este), desde el constructor (patrol 0→1).
  const player = new Player({ x: 6, y: 4 });
  return { grid, graph, guardian, player };
}

function simulate(guardian: Guardian, player: Player, seconds: number): void {
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    guardian.update(dt, player, 'astar', 'waypoints');
    if (guardian.caughtPlayer) return;
  }
}

describe('guardia: percepción y captura (simulación)', () => {
  it('detecta al jugador en campo abierto, alerta y termina capturándolo', () => {
    const { guardian, player } = makeWorld(false);
    guardian.update(1 / 60, player, 'astar', 'waypoints');
    expect(guardian.state).toBe('alert'); // pasa a Alerta al razonar la fuente
    simulate(guardian, player, 10);
    expect(guardian.caughtPlayer).toBe(true);
  });

  it('no atraviesa la pared de árboles: no detecta y sigue en patrulla', () => {
    const { guardian, player } = makeWorld(true);
    simulate(guardian, player, 6);
    expect(guardian.state).toBe('patrol');
    expect(guardian.caughtPlayer).toBe(false);
  });

  it('un jugador escondido en el arbusto es invisible', () => {
    const { guardian, player, grid } = makeWorld(false);
    grid.set(6, 4, 'bush');
    player.hidden = true;
    simulate(guardian, player, 6);
    expect(guardian.state).toBe('patrol');
    expect(guardian.caughtPlayer).toBe(false);
  });

  it('escondido, no puede ser capturado aunque el guardián llegue hasta el arbusto', () => {
    const { guardian, player, grid } = makeWorld(false);
    grid.set(6, 4, 'bush');
    guardian.state = 'chase'; // ya venía persiguiéndolo
    guardian.lastKnown = { x: 6, y: 4 }; // última celda vista: el arbusto
    player.hidden = true;
    simulate(guardian, player, 8); // el guardián camina hasta la celda y no ve a nadie
    expect(guardian.caughtPlayer).toBe(false);
  });

  it('si el jugador sale del escondite a la vista, el guardián lo captura', () => {
    const { guardian, player, grid } = makeWorld(false);
    grid.set(6, 4, 'bush');
    guardian.state = 'chase';
    guardian.lastKnown = { x: 6, y: 4 };
    player.hidden = false; // sale del arbusto: vuelve a ser visible
    simulate(guardian, player, 8);
    expect(guardian.caughtPlayer).toBe(true);
  });

  it('al activar un altar, una perturbación lo desvía a investigar (Alerta)', () => {
    const { guardian, player } = makeWorld(true); // sin línea de visión
    guardian.notifyDisturbance({ x: 2, y: 4 });
    guardian.update(1 / 60, player, 'astar', 'waypoints');
    expect(guardian.state).toBe('alert');
  });
});

describe('H4.1 patrulla cíclica + telemetría', () => {
  it('patrulla un ciclo con enlace válido y emite telemetría observable', () => {
    const grid = new Grid(9, 9, 'grass');
    const graph: WaypointGraph = {
      nodes: [{ x: 0, y: 4 }, { x: 8, y: 4 }],
      edges: new Map([['0-1', [{ x: 0, y: 4 }, { x: 8, y: 4 }]]]),
      patrol: [0, 1],
    };
    const guardian = new Guardian(grid, graph);
    const player = new Player({ x: 8, y: 8 });
    player.hidden = true; // sin percepción válida: se prueba H4.1, no H4.2/H4.3
    const seen: string[] = [];
    guardian.onTransition = (event) => seen.push(event.event);

    simulate(guardian, player, 10);

    expect(guardian.state).toBe('patrol');
    expect(seen).toContain('patrol_edge_selected');
    expect(seen).toContain('patrol_node_reached');
    expect(guardian.transitions.some((e) => e.hito === 'H4.1')).toBe(true);
    expect(guardian.transitions.every((e) => typeof e.atMs === 'number')).toBe(true);
  });

  it('no atraviesa obstáculos ni se bloquea ante destino inaccesible', () => {
    const grid = new Grid(9, 9, 'grass');
    grid.set(8, 4, 'tree');
    const graph: WaypointGraph = {
      nodes: [{ x: 0, y: 4 }, { x: 8, y: 4 }],
      edges: new Map(),
      patrol: [0, 1],
    };
    const guardian = new Guardian(grid, graph);
    const player = new Player({ x: 8, y: 8 });
    player.hidden = true;

    guardian.update(1 / 60, player, 'astar', 'waypoints');

    expect(guardian.state).toBe('patrol');
    expect(guardian.transitions.some((e) => e.event === 'patrol_target_inaccessible' && e.inaccessible === true)).toBe(true);
    expect(guardian.transitions.every((e) => e.pathValid !== true)).toBe(true);
  });

  it('soporta patrulla vacía sin lanzar y con telemetría', () => {
    const grid = new Grid(9, 9, 'grass');
    const graph: WaypointGraph = { nodes: [], edges: new Map(), patrol: [] };
    const guardian = new Guardian(grid, graph);
    const player = new Player({ x: 8, y: 8 });
    player.hidden = true;

    expect(() => guardian.update(1 / 60, player, 'astar', 'waypoints')).not.toThrow();
    expect(guardian.state).toBe('patrol');
    expect(guardian.transitions.some((e) => e.event === 'patrol_no_valid_node')).toBe(true);
  });
});

describe('H4.2 investigar sonido / última posición conocida', () => {
  it('sonido sin visión dispara alerta, investiga, pero NO actualiza lastKnown ni confirma chase', () => {
    const { guardian, player } = makeWorld(false);
    player.pos = { x: -0.5, y: 4.5 }; // fuera del cono, dentro de audición
    player.noiseLevel = 1;
    guardian.lastKnown = { x: 3, y: 3 };

    guardian.update(1 / 60, player, 'astar', 'waypoints');

    expect(guardian.state).toBe('alert');
    expect(guardian.lastKnown).toEqual({ x: 3, y: 3 }); // no se pisa por sonido
    expect(guardian.investigationTarget).toEqual({ x: -1, y: 4 });
    expect(guardian.transitions.some((e) => e.event === 'auditory_perception' && e.hito === 'H4.2')).toBe(true);

    guardian.update(1 / 60, player, 'astar', 'waypoints');
    expect(guardian.state).toBe('alert'); // sonido no confirma persecución
  });

  it('visión tiene prioridad sobre sonido y sí actualiza lastKnown', () => {
    const { guardian, player } = makeWorld(false);
    player.pos = { x: 1.5, y: 4.5 };
    player.noiseLevel = 6; // seen=true + heard=true
    guardian.lastKnown = { x: 3, y: 3 };

    guardian.update(1 / 60, player, 'astar', 'waypoints');

    expect(guardian.state).toBe('alert');
    expect(guardian.lastKnown).toEqual({ x: 1, y: 4 });
    expect(guardian.investigationTarget).toBeNull();

    guardian.update(1 / 60, player, 'astar', 'waypoints');
    expect(guardian.state).toBe('chase'); // H4.3: visión válida confirma
  });

  it('última posición conocida no cambia sin percepción válida', () => {
    const { guardian, player } = makeWorld(false);
    guardian.lastKnown = { x: 2, y: 2 };
    player.pos = { x: 8, y: 8 }; // fuera de visión y sin ruido
    player.noiseLevel = 0;

    guardian.update(1 / 60, player, 'astar', 'waypoints');

    expect(guardian.state).toBe('patrol');
    expect(guardian.lastKnown).toEqual({ x: 2, y: 2 });
  });
});

describe('H4.3 persecución con percepción visual válida', () => {
  it('percepción visual válida confirma chase; sonido no; telemetría H4.3', () => {
    const { guardian, player } = makeWorld(false);
    player.pos = { x: 1.5, y: 4.5 };
    player.noiseLevel = 0;

    guardian.update(1 / 60, player, 'astar', 'waypoints');
    expect(guardian.state).toBe('alert');
    guardian.update(1 / 60, player, 'astar', 'waypoints');

    expect(guardian.state).toBe('chase');
    expect(guardian.lastKnown).toEqual({ x: 1, y: 4 });
    expect(guardian.transitions.some((e) => e.to === 'chase' && e.event === 'alert_confirm_visual' && e.hito === 'H4.3')).toBe(true);
  });

  it('cercano ≤ VISION_NEAR detecta incluso agachado', () => {
    const { guardian, player } = makeWorld(false);
    player.pos = { x: 1.5, y: 4.5 };
    player.crouching = true;
    player.noiseLevel = 0;

    guardian.update(1 / 60, player, 'astar', 'waypoints');

    expect(guardian.state).toBe('alert'); // visión válida, no sólo sonido
  });

  it('destino inaccesible en persecución no atraviesa obstáculos ni bloquea; vuelve', () => {
    const grid = new Grid(9, 9, 'grass');
    grid.set(8, 4, 'tree');
    const graph: WaypointGraph = { nodes: [{ x: 0, y: 4 }, { x: 8, y: 4 }], edges: new Map(), patrol: [0, 1] };
    const guardian = new Guardian(grid, graph);
    const player = new Player({ x: 8, y: 8 });
    player.hidden = true;
    guardian.state = 'chase';
    guardian.lastKnown = { x: 8, y: 4 };
    (guardian as unknown as { trailTimer: number }).trailTimer = 0; // estado chase válido sin trail previo

    simulate(guardian, player, 3);

    expect(guardian.transitions.some((e) => e.inaccessible === true)).toBe(true); // no obstáculos; no bloqueo
  });
});

describe('H4.4 búsqueda temporal', () => {
  it('perder visión pasa a search; tiempo agotado pasa a return', () => {
    const { guardian, player } = makeWorld(false);
    guardian.state = 'search';
    guardian.lastKnown = { x: 4, y: 4 };
    player.pos = { x: 8, y: 8 };
    player.noiseLevel = 0;

    guardian.update(1 / 60, player, 'astar', 'waypoints'); // searchStep no bloquea

    // sin searchCells/ruta no se bloquea; retorna
    expect(guardian.state).toBe('return');
    expect(guardian.transitions.some((e) => e.to === 'return' && e.from === 'search')).toBe(true);
  });

  it('sonido durante search re-cue a alert sin pisar lastKnown', () => {
    const { guardian, player } = makeWorld(false);
    guardian.state = 'search';
    guardian.lastKnown = { x: 4, y: 4 };
    player.pos = { x: -0.5, y: 4.5 };
    player.noiseLevel = 1;

    guardian.update(1 / 60, player, 'astar', 'waypoints');

    expect(guardian.state).toBe('alert');
    expect(guardian.lastKnown).toEqual({ x: 4, y: 4 });
  });

  it('re-percepción visual durante search vuelve a chase', () => {
    const { guardian, player } = makeWorld(false);
    guardian.state = 'search';
    guardian.lastKnown = { x: 4, y: 4 };
    player.pos = { x: 1.5, y: 4.5 };
    player.noiseLevel = 0;

    guardian.update(1 / 60, player, 'astar', 'waypoints');

    expect(guardian.state).toBe('chase');
  });
});

describe('H4.5 regreso a punto de patrulla válido', () => {
  it('return vuelve a patrol en punto transitable', () => {
    const { guardian, player } = makeWorld(false);
    guardian.state = 'return';
    player.hidden = true;
    player.noiseLevel = 0;

    simulate(guardian, player, 10);

    expect(guardian.state).toBe('patrol');
    expect(guardian.transitions.some((e) => e.event === 'return_node_reached' && e.hito === 'H4.5')).toBe(true);
  });

  it('patrulla vacía / destino inaccesible no se bloquea; queda en celda válida', () => {
    const grid = new Grid(9, 9, 'grass');
    const graph: WaypointGraph = { nodes: [], edges: new Map(), patrol: [] };
    const guardian = new Guardian(grid, graph);
    const player = new Player({ x: 8, y: 8 });
    player.hidden = true;
    guardian.state = 'return';

    simulate(guardian, player, 3);

    expect(guardian.state).toBe('patrol');
    expect(guardian.transitions.some((e) => e.event === 'return_target_inaccessible' || e.event === 'return_path_null_timeout')).toBe(true);
  });
});

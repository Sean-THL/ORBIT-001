"use strict";

var Orbits = (() => {
  const WIDTH = 800;
  const DEPTH = 500;
  const DT = 1 / 30;
  const SEPARATION = 12;
  const ALTITUDES = [150, 190, 230];
  const HUBS = [[65, 65], [735, 65], [735, 435], [65, 435]];
  const LIMIT = 12;

  function randomGenerator(seed) {
    let state = seed;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function makeCity() {
    const random = randomGenerator(8);
    const buildings = [];
    for (let column = 0; column < 7; column++) {
      for (let row = 0; row < 4; row++) {
        const x = 117 + column * 86;
        const y = 104 + row * 78;
        const width = 39 + random() * 19;
        const depth = 34 + random() * 16;
        const height = 19 + random() * (column > 1 && column < 5 ? 111 : 75);
        buildings.push({ x, y, width, depth, height });
      }
    }
    return { width: WIDTH, depth: DEPTH, buildings, hubs: HUBS, altitudes: ALTITUDES };
  }

  class Simulation {
    constructor({ count = 20, layered = false, avoidance = true, seed = 17 } = {}) {
      this.layered = layered;
      this.avoidance = avoidance;
      this.ticks = 0;
      this.completed = 0;
      this.entries = 0;
      this.activePairs = 0;
      this.previousPairs = new Set();
      this.nextMission = 0;
      this.randoms = Array.from({ length: count }, (_, id) =>
        randomGenerator((seed ^ Math.imul(id + 1, 0x9e3779b9)) >>> 0)
      );
      this.agents = this.randoms.map((_, id) => this.spawn(id));
    }

    spawn(id) {
      const random = this.randoms[id];
      const origin = Math.floor(random() * HUBS.length);
      const destination = (origin + 1 + Math.floor(random() * (HUBS.length - 1))) % HUBS.length;
      const [baseX, baseY] = HUBS[origin];
      const x = baseX + (random() - 0.5) * 46;
      const y = baseY + (random() - 0.5) * 46;
      const layer = Math.floor(random() * ALTITUDES.length);
      const z = ALTITUDES[this.layered ? layer : 0];
      return {
        id, mission: this.nextMission++, destination, x, y, z,
        heading: Math.atan2(HUBS[destination][1] - y, HUBS[destination][0] - x),
        conflict: false, trail: [[x, y, z]]
      };
    }

    measureSeparation() {
      const pairs = new Set();
      const agents = this.agents;
      for (const agent of agents) agent.conflict = false;
      for (let i = 0; i < agents.length; i++) {
        const first = agents[i];
        for (let j = i + 1; j < agents.length; j++) {
          const second = agents[j];
          const dx = first.x - second.x;
          const dy = first.y - second.y;
          const dz = first.z - second.z;
          if (dx * dx + dy * dy + dz * dz >= SEPARATION * SEPARATION) continue;
          const key = first.mission + ":" + second.mission;
          pairs.add(key);
          if (!this.previousPairs.has(key)) this.entries++;
          first.conflict = second.conflict = true;
        }
      }
      this.activePairs = pairs.size;
      this.previousPairs = pairs;
    }

    step() {
      const agents = this.agents;
      const velocities = agents.map(agent => {
        const [goalX, goalY] = HUBS[agent.destination];
        const dx = goalX - agent.x;
        const dy = goalY - agent.y;
        const distance = Math.hypot(dx, dy) || 1;
        return [42 * dx / distance, 42 * dy / distance];
      });

      if (this.avoidance) {
        for (let i = 0; i < agents.length; i++) {
          const first = agents[i];
          for (let j = i + 1; j < agents.length; j++) {
            const second = agents[j];
            if (first.z !== second.z) continue;
            const dx = first.x - second.x;
            const dy = first.y - second.y;
            const distance = Math.hypot(dx, dy);
            if (distance >= 35) continue;
            const force = (35 - distance) * 2;
            const pushX = distance === 0 ? force : force * dx / distance;
            const pushY = distance === 0 ? 0 : force * dy / distance;
            velocities[i][0] += pushX;
            velocities[i][1] += pushY;
            velocities[j][0] -= pushX;
            velocities[j][1] -= pushY;
          }
        }
      }

      this.ticks++;
      agents.forEach((agent, i) => {
        const [vx, vy] = velocities[i];
        const speed = Math.hypot(vx, vy);
        const scale = DT * Math.min(1, 65 / (speed || 1));
        agent.x = Math.max(LIMIT, Math.min(WIDTH - LIMIT, agent.x + vx * scale));
        agent.y = Math.max(LIMIT, Math.min(DEPTH - LIMIT, agent.y + vy * scale));
        if (speed > 1e-6) agent.heading = Math.atan2(vy, vx);
        if (this.ticks % 3 === 0) {
          agent.trail.push([agent.x, agent.y, agent.z]);
          if (agent.trail.length > 24) agent.trail.shift();
        }
      });

      // Sample post-motion positions before replacing completed missions.
      this.measureSeparation();
      let respawned = false;
      agents.forEach((agent, i) => {
        const [goalX, goalY] = HUBS[agent.destination];
        if (Math.hypot(agent.x - goalX, agent.y - goalY) >= 9) return;
        agents[i] = this.spawn(agent.id);
        this.completed++;
        respawned = true;
      });
      // Include new missions in the current telemetry without recounting existing pairs.
      if (respawned) this.measureSeparation();
    }
  }

  return { DT, SEPARATION, Simulation, makeCity };
})();

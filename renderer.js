"use strict";

class CityView {
  constructor(canvas, city) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.city = city;
    this.yaw = -0.46;
    this.pitch = 0.60;
    this.zoom = 1;
    this.trails = true;
  }

  setView(top = false) {
    this.yaw = top ? 0 : -0.46;
    this.pitch = top ? Math.PI / 2 : 0.60;
    this.zoom = 1;
  }

  orbit(yawDelta, pitchDelta) {
    this.yaw += yawDelta;
    this.pitch = Math.max(0.22, Math.min(Math.PI / 2, this.pitch + pitchDelta));
  }

  magnify(factor) {
    this.zoom = Math.max(0.65, Math.min(2.3, this.zoom * factor));
  }

  camera(width, height) {
    const cosine = Math.cos(this.yaw);
    const sine = Math.sin(this.yaw);
    const rise = Math.sin(this.pitch);
    const run = Math.cos(this.pitch);
    const halfWidth = this.city.width / 2;
    const halfDepth = this.city.depth / 2;
    const scale = Math.min(width / 975, height / 670) * this.zoom;
    return (x, y, z = 0) => {
      const localX = x - halfWidth;
      const localY = y - halfDepth;
      const horizontal = localX * cosine - localY * sine;
      const depth = localX * sine + localY * cosine;
      return [
        width / 2 + scale * horizontal,
        height * 0.55 + scale * (depth * rise - (z - 65) * run),
        depth * run + z * rise
      ];
    };
  }

  draw(simulation) {
    const canvas = this.canvas;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelsWide = Math.round(width * ratio);
    const pixelsHigh = Math.round(height * ratio);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
    const ctx = this.ctx;
    ctx.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);
    const backdrop = ctx.createRadialGradient(width * 0.53, height * 0.5, 0,
      width * 0.5, height * 0.55, Math.max(width, height) * 0.72);
    backdrop.addColorStop(0, "#142d3b");
    backdrop.addColorStop(1, "#0a131f");
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);

    const project = this.camera(width, height);
    const { width: mapWidth, depth: mapDepth, buildings, hubs, altitudes } = this.city;
    const outline = [[0, 0], [mapWidth, 0], [mapWidth, mapDepth], [0, mapDepth]];
    const polygon = (points, fill, stroke) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    };
    const line = (points, color, weight = 1) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
      ctx.lineWidth = 1;
    };

    polygon(outline.map(point => project(...point, -15)), "#0a151d", "#253e4e");
    polygon(outline.map(point => project(...point)), "#152a35", "#476576");
    for (let x = 0; x <= mapWidth; x += 25) {
      line([project(x, 0), project(x, mapDepth)], "#203844");
    }
    for (let y = 0; y <= mapDepth; y += 25) {
      line([project(0, y), project(mapWidth, y)], "#203844");
    }
    for (let x = 106; x < 710; x += 86) {
      line([project(x, 85), project(x, 410)], "#0e202a", 5);
    }
    for (let y = 93; y < 410; y += 78) {
      line([project(100, y), project(709, y)], "#0e202a", 5);
    }

    hubs.forEach(([x, y]) => {
      const pad = [[x - 23, y - 23], [x + 23, y - 23], [x + 23, y + 23], [x - 23, y + 23]];
      polygon(pad.map(point => project(...point)), "#20424a", "#5a9a9f");
    });

    const items = [];
    for (const building of buildings) {
      const { x, y, width: w, depth: d, height: z } = building;
      const footprint = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
      const ground = footprint.map(point => project(...point));
      const roof = footprint.map(point => project(...point, z));
      const walls = [0, 1, 2, 3]
        .map(i => ({ i, depth: ground[i][2] + ground[(i + 1) % 4][2] }))
        .sort((a, b) => b.depth - a.depth)
        .slice(0, 2);
      items.push({
        order: project(x + w / 2, y + d / 2)[2],
        draw() {
          for (const { i } of walls) {
            const next = (i + 1) % 4;
            polygon([ground[i], ground[next], roof[next], roof[i]],
              i % 2 ? "#294858" : "#345568", "#233d4d");
            for (let floor = 12; floor + 7 < z; floor += 11) {
              const [ax, ay] = footprint[i];
              const [bx, by] = footprint[next];
              line([project(ax * 0.84 + bx * 0.16, ay * 0.84 + by * 0.16, floor),
                project(ax * 0.16 + bx * 0.84, ay * 0.16 + by * 0.84, floor)],
              i % 2 ? "#365b6c" : "#436677", 0.7);
            }
          }
          polygon(roof, z > 85 ? "#58798c" : "#46677a", "#6c8999");
          if (z > 67) {
            polygon([[x + w * 0.25, y + d * 0.3], [x + w * 0.58, y + d * 0.3],
              [x + w * 0.58, y + d * 0.62], [x + w * 0.25, y + d * 0.62]]
              .map(point => project(...point, z + 0.2)), "#3f6071", "#688697");
          }
        }
      });
    }

    items.sort((a, b) => a.order - b.order).forEach(item => item.draw());

    const visibleAltitudes = simulation.layered ? altitudes : altitudes.slice(0, 1);
    ctx.setLineDash([4, 6]);
    for (const z of visibleAltitudes) {
      polygon(outline.map(point => project(...point, z)), null, "#6bb8b84c");
    }
    ctx.setLineDash([]);
    hubs.forEach(([x, y], i) => {
      const top = project(x, y, visibleAltitudes.at(-1));
      line([project(x, y), top], "#66c8bf59");
      for (const z of visibleAltitudes) {
        const [px, py] = project(x, y, z);
        ctx.fillStyle = "#97e4d6";
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }
      ctx.fillStyle = "#a7d4d5";
      ctx.font = "11px ui-monospace, monospace";
      ctx.fillText("H" + (i + 1), top[0] + 6, top[1] - 7);
    });

    const colors = ["#78eed8", "#7eb9fe", "#d4aeff"];
    const aircraft = simulation.agents.map(agent => ({
      agent, center: project(agent.x, agent.y, agent.z),
      color: agent.conflict ? "#ff8b80" : colors[altitudes.indexOf(agent.z)]
    })).sort((a, b) => a.center[2] - b.center[2]);
    if (this.trails) {
      for (const { agent, center, color } of aircraft) {
        ctx.globalAlpha = 0.42;
        line([...agent.trail.map(point => project(...point)), center], color, 1.3);
      }
      ctx.globalAlpha = 1;
    }
    for (const { agent, center: [x, y], color } of aircraft) {
      const tip = project(agent.x + 20 * Math.cos(agent.heading),
        agent.y + 20 * Math.sin(agent.heading), agent.z);
      const angle = Math.atan2(tip[1] - y, tip[0] - x);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      polygon([[7, 0], [-4, -4], [-2, 0], [-4, 4]], color, "#0f2430");
      ctx.restore();
      if (agent.conflict) {
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, 2 * Math.PI);
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    }
  }
}

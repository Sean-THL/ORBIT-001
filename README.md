# ORBITS 001 — Urban Airspace Intelligence

## Run V0.2

Open `index.html` in a desktop browser. The project uses Canvas 2D to project 3D geometry in software and ships with local JavaScript and CSS. No package install, web server, internet connection, or dedicated GPU is required. The standalone HTML release contains the same code in one file.

Drag the city to orbit, scroll to zoom, or use the camera buttons. With the city focused, the arrow keys rotate it and +/− zoom. Set aircraft count and choose one or three flight levels. Both controls reset the seeded run. Local separation can be toggled mid-run. Use Reset run after changing it to compare from the same initial conditions.

## V0.1 review

The original city mixed DOM reads, motion, metrics, and rendering in a single script. Its building heights were drawing offsets, aircraft flew in two coordinates, and the simulation step depended on browser frame timing. The original four hubs, direct missions, speed controls, and pairwise separation heuristic informed V0.2. The separate one-crossing HTML is a queueing example for fixed versus shared crossing slots.

## Architecture

| File | Responsibility |
| --- | --- |
| `simulation.js` | Seeded city geometry and missions, fixed 30 Hz motion, aircraft state, 3D separation metrics |
| `renderer.js` | Canvas projection, camera, city geometry, flight levels, aircraft and trails |
| `app.js` | Browser controls, fixed-step accumulator, and telemetry |
| `index.html`, `style.css` | Interface and layout |

The synthetic map is 800 × 500 m. Aircraft are point masses at a constant altitude per mission. The city has 28 buildings, all below the lowest flight level. Level options are 150 m alone or 150, 190 and 230 m. Random streams are seeded per aircraft slot, so the same seed produces the same sequence of origins and destinations per slot even when travel times change. The browser caps a single frame’s elapsed time at 100 ms to bound catch-up after interruptions.

Separation entries are distinct mission-pair transitions from outside to inside 12 m of 3D distance, sampled at simulation ticks and when completed missions are replaced. Spawn proximity counts. This model has no climb/descent, building collision checking, or continuous-time safety guarantees. The pair checks are quadratic and the interface supports 2–100 aircraft.

## Next experiment

Add direct and fixed-corridor route providers that emit waypoints from the same seeded demand. Compare completed missions, travel time, and pair entries with the same simulation clock and demand.

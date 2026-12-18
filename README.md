# ORBITS 001 — Urban Airspace
Open index.html in a browser on macOS. No dependencies or internet required.
Adjust aircraft count, time multiplier, separation heuristic; reset to compare runs.
V0.1 uses a synthetic city, 2D point masses flying above buildings, random hub missions, and pairwise repulsion. It is not ORCA, MPC, CBF, or a flight safety guarantee. Violations count pair entries below 12 simulation units; initial spawning can cause violations. No real-world units, obstacle collision or altitude dynamics yet.
Next: separate simulation from rendering, add seeded benchmark runs, graph routes, altitude layers, then a proper local planner.

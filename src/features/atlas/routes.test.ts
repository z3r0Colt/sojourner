import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { distanceKm } from "./geo";
import { buildRoadGraph, retracedLegs, routeLeg } from "./routes";

const roads = JSON.parse(readFileSync(join(__dirname, "../../../public/atlas/roads.geojson"), "utf8"));
const graph = buildRoadGraph(roads);

const at = {
  jerusalem: { lon: 35.23417, lat: 31.77667 },
  damascus: { lon: 36.30639, lat: 33.51111 },
  troas: { lon: 26.15861, lat: 39.75194 },
  neapolis: { lon: 24.415, lat: 40.935 },
  iconium: { lon: 32.49233, lat: 37.8722 },
  lystra: { lon: 32.3384, lat: 37.6017 },
  philippi: { lon: 24.28458, lat: 41.01207 },
  thessalonica: { lon: 22.94577, lat: 40.63777 },
  caesarea: { lon: 34.89167, lat: 32.5 },
  rome: { lon: 12.4852, lat: 41.8922 },
};

describe("journeys along the Roman roads", () => {
  it("goes by road where the roads serve", () => {
    for (const [a, b] of [
      ["jerusalem", "damascus"],
      ["iconium", "lystra"],
      ["philippi", "thessalonica"],
    ] as const) {
      const leg = routeLeg(graph, at[a], at[b]);
      expect(leg.by, `${a} to ${b}`).toBe("road");
      // Longer than the straight line, but not absurdly.
      const straight = distanceKm(at[a], at[b]);
      expect(leg.km).toBeGreaterThan(straight);
      expect(leg.km).toBeLessThan(straight * 1.7);
      expect(leg.coords.length).toBeGreaterThan(3);
    }
  });

  it("keeps a voyage a straight line", () => {
    expect(routeLeg(graph, at.troas, at.neapolis).by).toBe("direct");
    expect(routeLeg(graph, at.caesarea, at.rome).by).toBe("direct");
  });

  it("takes an Old Testament journey along the great routes, never a Roman road", () => {
    const ancient = buildRoadGraph(roads, "ancient");
    const hebron = { lon: 35.10222, lat: 31.52509 };
    const shechem = { lon: 35.28194, lat: 32.21361 };
    // Hebron to Shechem is the ridge route, the Way of the Patriarchs.
    const ridge = routeLeg(ancient, hebron, shechem);
    expect(ridge.by).toBe("road");
    expect(ridge.coords.length).toBeGreaterThan(3);
    // Philippi to Thessalonica was the Via Egnatia, which no older route
    // follows: before the Romans it is a straight line.
    expect(routeLeg(ancient, at.philippi, at.thessalonica).by).toBe("direct");
  });

  it("starts and ends on the stops themselves", () => {
    const leg = routeLeg(graph, at.jerusalem, at.damascus);
    expect(leg.coords[0]).toEqual([at.jerusalem.lon, at.jerusalem.lat]);
    expect(leg.coords[leg.coords.length - 1]).toEqual([at.damascus.lon, at.damascus.lat]);
  });
});

describe("a journey going back the way it came", () => {
  it("marks the way back over a road, and the way out", () => {
    // Paul's first journey: Iconium to Lystra to Derbe, then back to Lystra and Iconium.
    const derbe = { lon: 33.36, lat: 37.35 };
    const legs = [
      routeLeg(graph, at.iconium, at.lystra),
      routeLeg(graph, at.lystra, derbe),
      routeLeg(graph, derbe, at.lystra),
      routeLeg(graph, at.lystra, at.iconium),
    ];
    expect(retracedLegs(legs.map((l) => l.coords))).toEqual([true, true, true, true]);
  });

  it("marks a voyage sailed back, but not legs that only meet at a stop", () => {
    const t: [number, number] = [at.troas.lon, at.troas.lat];
    const n: [number, number] = [at.neapolis.lon, at.neapolis.lat];
    const p: [number, number] = [at.philippi.lon, at.philippi.lat];
    expect(retracedLegs([[t, n], [n, p]])).toEqual([false, false]);
    expect(retracedLegs([[t, n], [n, p], [p, n], [n, t]])).toEqual([true, true, true, true]);
  });

  it("leaves a leg that only shares the road into a town", () => {
    const out = routeLeg(graph, at.philippi, at.thessalonica);
    const on = routeLeg(graph, at.thessalonica, { lon: 22.2, lat: 40.52 }); // Berea
    expect(retracedLegs([out.coords, on.coords])).toEqual([false, false]);
  });

  it("ignores a leg between two stops at one spot", () => {
    const h: [number, number] = [35.1, 31.53];
    expect(retracedLegs([[h, h]])).toEqual([false]);
  });
});

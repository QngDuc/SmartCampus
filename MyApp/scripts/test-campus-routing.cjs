// Kiểm tra đồ thị của app bằng Node, không cần chạy React Native.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = (module, file) =>
  module._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText,
    file,
  );
const { locationCoordinates } = require("../data/campusMap.ts");
const {
  campusGraphSeed,
  canRoute,
  distance,
  findCampusRoute,
  insideCampus,
} = require("../data/campusRouting.ts");
const ids = Object.keys(locationCoordinates).map(Number).filter(canRoute);
// Tính độc lập khoảng cách ngắn nhất cho mọi cặp nút để đối chiếu với Dijkstra.
const { nodes, edges, destinations } = campusGraphSeed;
const nodeIndex = new Map(nodes.map((node, index) => [node.id, index]));
const shortest = nodes.map((_, i) =>
  nodes.map((_, j) => (i === j ? 0 : Infinity)),
);
for (const { from, to } of edges) {
  const a = nodeIndex.get(from);
  const b = nodeIndex.get(to);
  shortest[a][b] = shortest[b][a] = distance(nodes[a], nodes[b]);
}
for (let via = 0; via < nodes.length; via++)
  for (let from = 0; from < nodes.length; from++)
    for (let to = 0; to < nodes.length; to++)
      shortest[from][to] = Math.min(
        shortest[from][to],
        shortest[from][via] + shortest[via][to],
      );
const destinationIndex = new Map(
  destinations.map(({ id, nodeId }) => [Number(id), nodeIndex.get(nodeId)]),
);
let tested = 0;
for (const from of ids)
  for (const to of ids) {
    const route = findCampusRoute(from, to);
    assert.ok(route, `Thiếu tuyến ${from} → ${to}`);
    assert.equal(
      route.meters,
      Math.round(shortest[destinationIndex.get(from)][destinationIndex.get(to)]),
      `Tuyến ${from} → ${to} chưa ngắn nhất trên đồ thị`,
    );
    assert.deepEqual(
      route.points[0],
      locationCoordinates[from === 100 ? 10 : from],
    );
    assert.deepEqual(
      route.points.at(-1),
      locationCoordinates[to === 100 ? 10 : to],
    );
    let length = 0;
    for (let i = 0; i < route.points.length; i++) {
      assert.ok(insideCampus(route.points[i]));
      if (!i) continue;
      const a = route.points[i - 1],
        b = route.points[i];
      length += distance(a, b);
      for (let step = 0; step <= 100; step++) {
        const t = step / 100;
        assert.ok(
          insideCampus({
            latitude: a.latitude + (b.latitude - a.latitude) * t,
            longitude: a.longitude + (b.longitude - a.longitude) * t,
          }),
        );
      }
    }
    assert.ok(Math.abs(route.meters - length) <= 1);
    assert.equal(route.meters, findCampusRoute(to, from).meters);
    if (from === to) assert.equal(route.meters, 0);
    tested++;
  }
assert.equal(findCampusRoute(4, 1), null);
assert.equal(findCampusRoute(1, 999), null);
const mainGateTrackNearBridge = nodes[nodeIndex.get("agNearBridge")];
for (const to of [7, 17]) {
  const route = findCampusRoute(6, to);
  assert.ok(
    route.points.some((point) => distance(point, mainGateTrackNearBridge) < 0.2),
    `Nhà số 6 → ${to} phải dùng một đoạn track Cổng chính`,
  );
  assert.ok(
    route.meters < findCampusRoute(6, 10).meters + findCampusRoute(10, to).meters,
    `Nhà số 6 → ${to} có thể rẽ trước khi đi tới cổng`,
  );
}
const hallToHouse8 = findCampusRoute(17, 8);
assert.ok(
  hallToHouse8.meters <
    findCampusRoute(17, 16).meters + findCampusRoute(16, 8).meters,
  "Hội trường 400 chỗ → Nhà số 8 phải tận dụng giao điểm thay vì vòng qua KTX Lào",
);
assert.ok(
  hallToHouse8.points.some((point) =>
    campusGraphSeed.nodes.some((node) =>
      node.id.startsWith("surveyedCrossing_") &&
      node.latitude === point.latitude && node.longitude === point.longitude,
    ),
  ),
);
assert.equal(insideCampus({ latitude: 10, longitude: 106 }), false);
console.log(
  `PASS: ${tested} tuyến ngắn nhất, điểm đầu/cuối, độ dài, chiều ngược và giới hạn khuôn viên.`,
);

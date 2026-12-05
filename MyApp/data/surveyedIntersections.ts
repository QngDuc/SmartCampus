import type { Coordinate } from "./campusMap";

type Link = [string, string];
type Split = { t: number; id: string };

// Split surveyed segments at crossings so routing can change tracks there.
// Approximate diagram links and connectors are deliberately excluded.
export function connectSurveyedIntersections(
  nodes: Record<string, Coordinate>,
  links: Link[],
): Link[] {
  const splits: Split[][] = links.map(([a, b]) => [
    { t: 0, id: a },
    { t: 1, id: b },
  ]);
  const idsByPosition = new Map<string, string>();
  const positionKey = (p: Coordinate) =>
    `${p.latitude.toFixed(9)},${p.longitude.toFixed(9)}`;
  const epsilon = 1e-8;

  for (let i = 0; i < links.length; i++) {
    const [aId, bId] = links[i];
    const a = nodes[aId], b = nodes[bId];
    const x = b.longitude - a.longitude, y = b.latitude - a.latitude;
    for (let j = i + 1; j < links.length; j++) {
      const [cId, dId] = links[j];
      if (links[i].includes(cId) || links[i].includes(dId)) continue;
      const c = nodes[cId], d = nodes[dId];
      const u = d.longitude - c.longitude, v = d.latitude - c.latitude;
      const denominator = x * v - y * u;
      if (Math.abs(denominator) <= 1e-12 * Math.hypot(x, y) * Math.hypot(u, v)) continue;
      const dx = c.longitude - a.longitude, dy = c.latitude - a.latitude;
      const t = (dx * v - dy * u) / denominator;
      const s = (dx * y - dy * x) / denominator;
      if (t < -epsilon || t > 1 + epsilon || s < -epsilon || s > 1 + epsilon) continue;

      const point = {
        latitude: a.latitude + y * t,
        longitude: a.longitude + x * t,
      };
      const key = positionKey(point);
      let id = idsByPosition.get(key);
      if (!id) {
        id = `surveyedCrossing_${idsByPosition.size}`;
        idsByPosition.set(key, id);
        nodes[id] = point;
      }
      splits[i].push({ t: Math.max(0, Math.min(1, t)), id });
      splits[j].push({ t: Math.max(0, Math.min(1, s)), id });
    }
  }

  return splits.flatMap((segment) => {
    // Keep original endpoint IDs connected even if the crossing lands on one.
    const ordered = segment.sort((a, b) => a.t - b.t);
    const result: Link[] = [];
    for (let i = 1; i < ordered.length; i++) {
      if (ordered[i - 1].id !== ordered[i].id) {
        result.push([ordered[i - 1].id, ordered[i].id]);
      }
    }
    return result;
  });
}

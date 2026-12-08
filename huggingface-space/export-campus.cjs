const fs = require('node:fs');
const path = require('node:path');

// Match the TypeScript loading used by MyApp/scripts/test-campus-routing.cjs.
const ts = require(require.resolve('typescript', { paths: [path.join(__dirname, '../MyApp')] }));
require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  module._compile(outputText, filename);
};

const { locations } = require('../MyApp/data/mockData.ts');
const { approximateLocationIds, locationCoordinates } = require('../MyApp/data/campusMap.ts');
const { campusBoundary, canRoute, findCampusRoute } = require('../MyApp/data/campusRouting.ts');

const latLng = ({ latitude, longitude }) => [latitude, longitude];
const places = locations.map((place) => ({
  ...place,
  coordinates: locationCoordinates[place.id] ? latLng(locationCoordinates[place.id]) : null,
  approximate: approximateLocationIds.has(place.id),
  // The campus's center marker is distinct from the main gate used by its route alias.
  routable: place.id !== 100 && canRoute(place.id),
}));
const stops = places.filter((place) => place.routable);
const routes = {};
const points = [];
const pointIds = new Map();

for (const from of stops) {
  for (const to of stops) {
    if (from.id === to.id) continue;
    const route = findCampusRoute(from.id, to.id);
    if (!route) continue;
    routes[`${from.id}:${to.id}`] = {
      meters: route.meters,
      minutes: route.minutes,
      points: route.points.map((point) => {
        const coordinates = latLng(point);
        const key = coordinates.join(',');
        if (!pointIds.has(key)) {
          pointIds.set(key, points.length);
          points.push(coordinates);
        }
        return pointIds.get(key);
      }),
    };
  }
}

fs.writeFileSync(path.join(__dirname, 'campus.json'), JSON.stringify({
  places, boundary: campusBoundary.map(latLng), points, routes,
}) + '\n');

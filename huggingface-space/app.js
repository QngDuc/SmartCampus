const get = (id) => document.getElementById(id);
const fold = (value) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim();

async function start() {
  const response = await fetch('./campus.json');
  if (!response.ok) throw new Error('Campus data unavailable');
  const { places, boundary, routes, points } = await response.json();
  const from = get('from');
  const to = get('to');
  const search = get('search');
  const details = get('details');
  const destination = get('use-destination');
  const result = get('route-result');
  const markers = new Map();
  let selected;
  let map;
  let line;

  if (window.L) {
    map = L.map('map', { zoomSnap: 0.25 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxNativeZoom: 19,
      maxZoom: 21,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const outline = L.polygon(boundary, { color: '#287951', weight: 2, fillOpacity: 0.09, interactive: false }).addTo(map);
    const showCampus = () => map.fitBounds(outline.getBounds(), { padding: [24, 24] });
    showCampus();
    get('reset-map').addEventListener('click', showCampus);
    get('reset-map').disabled = false;
    line = L.polyline([], { color: '#184add', weight: 6, opacity: 0.9, interactive: false }).addTo(map);
  } else {
    get('map').textContent = 'Không tải được bản đồ. Bạn vẫn có thể xem địa điểm và khoảng cách.';
  }

  const stops = places.filter((place) => place.routable);
  for (const place of stops) {
    from.add(new Option(place.name, place.id));
    to.add(new Option(place.name, place.id));
  }
  from.value = '10';
  to.value = '1';

  function showRoute() {
    const route = routes[`${from.value}:${to.value}`];
    line?.setLatLngs(route ? route.points.map((id) => points[id]) : []);
    if (from.value === to.value) {
      result.textContent = 'Chọn hai địa điểm khác nhau.';
    } else if (route) {
      result.textContent = `${route.meters.toLocaleString('vi-VN')} m · khoảng ${route.minutes} phút`;
      if (line) map.fitBounds(line.getBounds(), { padding: [38, 38], maxZoom: 19 });
    } else {
      result.textContent = 'Chưa có tuyến đi bộ cho hai địa điểm này.';
    }
  }

  function choose(place) {
    selected = place;
    const title = document.createElement('h3');
    title.textContent = place.name;
    const description = document.createElement('p');
    description.textContent = place.description;
    const hours = document.createElement('p');
    hours.textContent = `Giờ hoạt động (dữ liệu mẫu): ${place.hours}`;
    details.replaceChildren(title, description, hours);
    if (place.approximate || !place.coordinates) {
      const note = document.createElement('p');
      note.className = 'note';
      note.textContent = place.approximate ? 'Vị trí ước lượng.' : 'Chưa có vị trí trên bản đồ.';
      details.append(note);
    }
    destination.hidden = !place.routable;
    for (const button of get('places').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.value === String(place.id)));
    }
    if (markers.has(place.id)) {
      map.panInside(place.coordinates, { padding: [40, 40] });
      markers.get(place.id).openPopup();
    }
  }

  function showPlaces() {
    const query = fold(search.value);
    const list = get('places');
    list.replaceChildren();
    for (const place of places.filter(({ name, category }) => fold(`${name} ${category}`).includes(query))) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const category = document.createElement('small');
      button.value = place.id;
      button.setAttribute('aria-pressed', String(selected?.id === place.id));
      button.textContent = place.name;
      category.textContent = place.category;
      button.append(category);
      button.addEventListener('click', () => choose(place));
      item.append(button);
      list.append(item);
    }
    if (!list.children.length) {
      const empty = document.createElement('li');
      empty.textContent = 'Không tìm thấy địa điểm.';
      list.append(empty);
    }
  }

  if (map) {
    for (const place of places.filter(({ coordinates }) => coordinates)) {
      const label = document.createElement('strong');
      label.textContent = place.name;
      const marker = L.marker(place.coordinates, { title: place.name, alt: place.name })
        .addTo(map).bindPopup(label).on('click', () => choose(place));
      markers.set(place.id, marker);
    }
  }
  from.addEventListener('change', showRoute);
  to.addEventListener('change', showRoute);
  get('swap').addEventListener('click', () => {
    [from.value, to.value] = [to.value, from.value];
    showRoute();
  });
  search.addEventListener('input', showPlaces);
  destination.addEventListener('click', () => {
    to.value = String(selected.id);
    map?.closePopup();
    showRoute();
  });
  for (const control of [from, to, search, get('swap')]) control.disabled = false;
  showPlaces();
  showRoute();
  if (map) map.fitBounds(L.latLngBounds(boundary), { padding: [24, 24] });
}

start().catch((error) => {
  console.error(error);
  get('route-result').textContent = 'Không tải được dữ liệu khuôn viên. Vui lòng tải lại trang.';
});

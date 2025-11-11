// --- Setup map ---
const map = L.map("map").setView([20, 0], 3); // global view
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);

// --- Decode function ---
function decodeBlitzortung(data) {
  const dict = [];
  for (let i = 0; i < 256; i++) dict[i] = String.fromCharCode(i);
  let currChar = data[0];
  let oldPhrase = currChar;
  const out = [currChar];
  let code = 256;
  let phrase;
  for (let i = 1; i < data.length; i++) {
    const currCode = data.charCodeAt(i);
    if (currCode < 256) {
      phrase = dict[currCode];
    } else {
      phrase = dict[currCode] ? dict[currCode] : (oldPhrase + currChar);
    }
    out.push(phrase);
    currChar = phrase.charAt(0);
    dict[code] = oldPhrase + currChar;
    code++;
    oldPhrase = phrase;
  }
  return out.join("");
}

// --- Connect to WebSocket ---
const ws = new WebSocket("wss://ws1.blitzortung.org/");
ws.binaryType = "arraybuffer";

ws.onopen = () => {
  console.log("✅ Connected to Blitzortung");
  ws.send(JSON.stringify({ a: 111 }));
};

ws.onmessage = (event) => {
  let text;
  if (event.data instanceof ArrayBuffer) {
    text = new TextDecoder("latin1").decode(event.data);
  } else {
    text = event.data;
  }

  const decoded = decodeBlitzortung(text);
  try {
    const data = JSON.parse(decoded);

    // Expect fields like lat, lon, tim
    if (data.lat && data.lon) {
      const time = new Date(data.tim * 1000).toLocaleTimeString();
      const marker = L.circleMarker([data.lat, data.lon], {
        radius: 5,
        color: "yellow",
        fillColor: "orange",
        fillOpacity: 0.8,
      }).addTo(map);
      marker.bindPopup(`⚡ Lightning<br>Time: ${time}<br>Lat: ${data.lat}<br>Lon: ${data.lon}`);

      // fade marker
      setTimeout(() => map.removeLayer(marker), 30000);
    }
  } catch {
    // not JSON, ignore
  }
};

ws.onerror = (err) => console.error("WebSocket error:", err);

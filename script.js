// Uses the free Open-Meteo API (no API key needed)
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const form = document.getElementById("search-form");
const cityInput = document.getElementById("city");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");
const historyEl = document.getElementById("history");

// WMO weather code -> [emoji, description]
const CODES = {
  0: ["☀️", "Clear sky"], 1: ["🌤️", "Mainly clear"], 2: ["⛅", "Partly cloudy"], 3: ["☁️", "Overcast"],
  45: ["🌫️", "Fog"], 48: ["🌫️", "Rime fog"], 51: ["🌦️", "Light drizzle"], 53: ["🌦️", "Drizzle"],
  55: ["🌧️", "Heavy drizzle"], 61: ["🌧️", "Light rain"], 63: ["🌧️", "Rain"], 65: ["🌧️", "Heavy rain"],
  71: ["🌨️", "Light snow"], 73: ["🌨️", "Snow"], 75: ["❄️", "Heavy snow"],
  80: ["🌦️", "Rain showers"], 81: ["🌧️", "Heavy showers"], 82: ["⛈️", "Violent showers"],
  95: ["⛈️", "Thunderstorm"], 96: ["⛈️", "Thunderstorm with hail"], 99: ["⛈️", "Severe thunderstorm"],
};
const codeInfo = (c) => CODES[c] || ["❓", "Unknown"];

function setStatus(msg) { statusEl.textContent = msg; }

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

async function getWeather(city) {
  setStatus("Loading...");
  resultEl.hidden = true;
  try {
    const geo = await fetchJson(`${GEO_URL}?name=${encodeURIComponent(city)}&count=1`);
    if (!geo.results || geo.results.length === 0) throw new Error("City not found");
    const { latitude, longitude, name, country } = geo.results[0];

    const params = new URLSearchParams({
      latitude, longitude, timezone: "auto", forecast_days: 5,
      current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
      daily: "temperature_2m_max,temperature_2m_min,weather_code",
    });
    const data = await fetchJson(`${WEATHER_URL}?${params}`);
    render(`${name}, ${country}`, data);
    saveHistory(name);
    setStatus("");
  } catch (err) {
    setStatus(err.message || "Something went wrong");
  }
}

function render(place, data) {
  const c = data.current;
  const [icon, desc] = codeInfo(c.weather_code);
  document.getElementById("place").textContent = place;
  document.getElementById("icon").textContent = icon;
  document.getElementById("temp").textContent = `${Math.round(c.temperature_2m)}°C`;
  document.getElementById("desc").textContent = desc;
  document.getElementById("extra").textContent =
    `Humidity ${c.relative_humidity_2m}% · Wind ${c.wind_speed_10m} km/h`;

  const forecastEl = document.getElementById("forecast");
  forecastEl.innerHTML = "";
  data.daily.time.forEach((date, i) => {
    const day = new Date(date).toLocaleDateString("en", { weekday: "short" });
    const [ic] = codeInfo(data.daily.weather_code[i]);
    const div = document.createElement("div");
    div.className = "day";
    div.innerHTML = `${day}<span>${ic}</span>${Math.round(data.daily.temperature_2m_max[i])}° / ${Math.round(data.daily.temperature_2m_min[i])}°`;
    forecastEl.appendChild(div);
  });
  resultEl.hidden = false;
}

// Recent searches stored in localStorage
function loadHistory() {
  try { return JSON.parse(localStorage.getItem("weatherHistory")) || []; }
  catch { return []; }
}
function saveHistory(city) {
  const list = [city, ...loadHistory().filter((c) => c.toLowerCase() !== city.toLowerCase())].slice(0, 5);
  localStorage.setItem("weatherHistory", JSON.stringify(list));
  renderHistory();
}
function renderHistory() {
  historyEl.innerHTML = "";
  loadHistory().forEach((city) => {
    const li = document.createElement("li");
    li.textContent = city;
    li.addEventListener("click", () => { cityInput.value = city; getWeather(city); });
    historyEl.appendChild(li);
  });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (city) getWeather(city);
});
renderHistory();

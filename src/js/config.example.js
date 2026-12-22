/* Household settings. Copy this file to config.js (which git ignores), edit it, then run ./build.sh.
 * ./build.sh creates config.js from this file automatically the first time. */
var CONFIG = {
  // Weather (Open-Meteo, no account). Set lat/lon for the house; null hides the widget.
  // Tip: 2 decimal places (~1 km) is plenty for weather and doesn't pinpoint your house.
  weather: null, // e.g. { lat: 40.71, lon: -74.01, unit: 'fahrenheit' }

  // NBA scores (ESPN public scoreboard). Team abbreviations to show first, e.g. ['LAL', 'GS'].
  // Empty list = just show today's games. enabled: false hides the widget.
  nba: { enabled: true, teams: [], maxGames: 5 },

  // Friendly names for the HDMI ports, e.g. { 1: 'PlayStation', 2: 'Cable box' }.
  hdmiNames: { 1: 'HDMI 1', 2: 'HDMI 2' }
};

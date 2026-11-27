// Daily forecast lookup from the trigger-based template sensor
// (sensor.weather_forecast_daily, list in attributes.forecast).

/**
 * Map 'YYYY-MM-DD' -> {c: condition, hi, lo}.
 *
 * The date comes from the date part of the forecast's own timestamp, not from
 * converting it to local time: providers stamp a day at different hours
 * (met.no uses 17:00 UTC, others midnight UTC), and converting midnight UTC to
 * US time would land on the previous day.
 */
export function forecastMap(stateObj) {
  const map = {};
  const list = (stateObj && stateObj.attributes && stateObj.attributes.forecast) || [];
  for (const f of list) {
    if (!f || !f.datetime) continue;
    map[String(f.datetime).slice(0, 10)] = {
      c: f.condition,
      hi: Math.round(f.temperature),
      lo: f.templow != null ? Math.round(f.templow) : null,
    };
  }
  return map;
}

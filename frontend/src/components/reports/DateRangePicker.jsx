import { useState } from "react";

const MANILA_TIME_ZONE = "Asia/Manila";
const MAX_RANGE_DAYS = 366;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function getManilaToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: MANILA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function shiftCalendarDate(date, days) {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return [
    shifted.getUTCFullYear(),
    String(shifted.getUTCMonth() + 1).padStart(2, "0"),
    String(shifted.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function getLastSevenDays() {
  const to = getManilaToday();
  return { from: shiftCalendarDate(to, -6), to };
}

function getThisMonth() {
  const to = getManilaToday();
  return { from: `${to.slice(0, 7)}-01`, to };
}

function getInclusiveDayCount(from, to) {
  const fromTime = Date.parse(`${from}T00:00:00Z`);
  const toTime = Date.parse(`${to}T00:00:00Z`);
  return Math.floor((toTime - fromTime) / MILLISECONDS_PER_DAY) + 1;
}

export default function DateRangePicker({ value, onChange }) {
  const [preset, setPreset] = useState("last7days");
  const [customRange, setCustomRange] = useState(value);

  function choosePreset(nextPreset) {
    setPreset(nextPreset);
    if (nextPreset === "last7days") {
      const nextRange = getLastSevenDays();
      setCustomRange(nextRange);
      onChange(nextRange);
    } else if (nextPreset === "thisMonth") {
      const nextRange = getThisMonth();
      setCustomRange(nextRange);
      onChange(nextRange);
    } else {
      setCustomRange(value);
    }
  }

  function updateCustomRange(field, nextValue) {
    const nextRange = { ...customRange, [field]: nextValue };
    setCustomRange(nextRange);
    if (
      nextRange.from &&
      nextRange.to &&
      nextRange.from <= nextRange.to &&
      getInclusiveDayCount(nextRange.from, nextRange.to) <= MAX_RANGE_DAYS
    ) {
      onChange(nextRange);
    } else {
      onChange(null);
    }
  }

  const rangeError = !customRange.from || !customRange.to
    ? "Choose both a start and end date."
    : customRange.from > customRange.to
      ? "The start date must be on or before the end date."
      : getInclusiveDayCount(customRange.from, customRange.to) > MAX_RANGE_DAYS
        ? "Choose a range of 366 days or fewer."
      : "";

  return (
    <section className="report-date-range" aria-label="Report date range">
      <label className="report-preset-label" htmlFor="report-range-preset">Date range</label>
      <select
        id="report-range-preset"
        className="report-preset-select"
        value={preset}
        onChange={(event) => choosePreset(event.target.value)}
      >
        <option value="last7days">Last 7 days</option>
        <option value="thisMonth">This month</option>
        <option value="custom">Custom</option>
      </select>

      {preset === "custom" && (
        <div className="report-custom-range">
          <div className="report-date-field">
            <label htmlFor="report-from-date">From</label>
            <input
              id="report-from-date"
              type="date"
              value={customRange.from}
              max={customRange.to || undefined}
              aria-invalid={Boolean(rangeError)}
              aria-describedby={rangeError ? "report-date-error" : undefined}
              onChange={(event) => updateCustomRange("from", event.target.value)}
            />
          </div>
          <div className="report-date-field">
            <label htmlFor="report-to-date">To</label>
            <input
              id="report-to-date"
              type="date"
              value={customRange.to}
              min={customRange.from || undefined}
              aria-invalid={Boolean(rangeError)}
              aria-describedby={rangeError ? "report-date-error" : undefined}
              onChange={(event) => updateCustomRange("to", event.target.value)}
            />
          </div>
          {rangeError && <p className="report-date-error" id="report-date-error" role="alert">{rangeError}</p>}
        </div>
      )}
    </section>
  );
}

export { getLastSevenDays };

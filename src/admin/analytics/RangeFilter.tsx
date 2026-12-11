import { useState } from "react";

import { indiaToday, PRESETS, rangeFor, type Preset } from "./range";

export function useRange(initial: Preset = "30d") {
  const [preset, setPreset] = useState<Preset>(initial);
  const [custom, setCustom] = useState({ from: indiaToday(), to: indiaToday() });
  return { preset, setPreset, custom, setCustom, range: rangeFor(preset, custom) };
}

export function RangeFilter({
  state,
  children,
}: {
  state: ReturnType<typeof useRange>;
  children?: React.ReactNode;
}) {
  const { preset, setPreset, custom, setCustom } = state;
  return (
    <div className="ga-actions" style={{ marginBottom: 14 }}>
      <select
        className="ga-input ga-auto"
        aria-label="Period"
        value={preset}
        onChange={(e) => setPreset(e.target.value as Preset)}
      >
        {PRESETS.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {preset === "custom" &&
        (["from", "to"] as const).map((key) => (
          <label key={key} className="ga-muted">
            {key === "from" ? "Start " : "End "}
            <input
              type="date"
              className="ga-input ga-auto"
              value={custom[key]}
              max={indiaToday()}
              onChange={(e) => setCustom({ ...custom, [key]: e.target.value })}
            />
          </label>
        ))}
      {children}
    </div>
  );
}

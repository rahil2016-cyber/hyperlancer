import React from 'react';

/** Circular progress around avatar (Naukri-style). Percent 0–100. */
export function ProfileCompletionRing({ percent, children }) {
  const r = 34;
  const stroke = 5;
  const size = (r + stroke) * 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = c - (clamped / 100) * c;
  const green = clamped >= 100 ? '#16a34a' : '#22c55e';

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg
        className="absolute inset-0 -rotate-90"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden
      >
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={green}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div
        className="absolute rounded-full overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center text-lg font-black text-[#0986c6]"
        style={{
          top: stroke + 4,
          left: stroke + 4,
          right: stroke + 4,
          bottom: stroke + 4
        }}
      >
        {children}
      </div>
    </div>
  );
}

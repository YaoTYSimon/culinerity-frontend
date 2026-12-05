import { PLATE_CENTRE } from './PlateRim';

interface Props {
  days: number;
  /** The daily amount as text, "$14.28". */
  amount: string;
  /** What "a day" is called in the language. */
  unit: string;
  /** The whole picture in one sentence for screen readers. */
  label: string;
}

const RIM_R = 112;
const DOT_R = 6;

/** A round plate with one dot per day around its rim and the daily amount in the middle. The label carries the meaning. */
export function PaydayPlate({ days, amount, unit, label }: Props) {
  const dots = Array.from({ length: days }, (_, i) => {
    const a = (i / days) * 2 * Math.PI - Math.PI / 2;
    return { x: PLATE_CENTRE + RIM_R * Math.cos(a), y: PLATE_CENTRE + RIM_R * Math.sin(a) };
  });
  return (
    <svg role="img" aria-label={label} viewBox="0 0 260 260" className="block w-full max-w-[260px]" fontFamily="inherit">
      <circle cx={PLATE_CENTRE} cy={PLATE_CENTRE} r="126" className="fill-surface" />
      <circle cx={PLATE_CENTRE} cy={PLATE_CENTRE} r="98" className="fill-bg" />
      {dots.map((d, i) => (
        <circle key={i} data-day cx={d.x} cy={d.y} r={days > 20 ? DOT_R - 1 : DOT_R} className="fill-ink" />
      ))}
      <text x={PLATE_CENTRE} y={PLATE_CENTRE + 14} textAnchor="middle" fontWeight="800" fontSize={amount.length > 7 ? 38 : 48} className="fill-ink">{amount}</text>
      <text x={PLATE_CENTRE} y={PLATE_CENTRE + 44} textAnchor="middle" fontWeight="600" fontSize="20" className="fill-muted">{unit}</text>
    </svg>
  );
}

import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import {
  MAP_COUNCILS, MAP_VIEWBOX, countInView, dotRadius, fanOut, isInsideMap, localViewBox, panViewBox, projectPoint, ringsVisible, zoomViewBox,
  type MapDot, type PlaceKind, type PriceGroup, type RegisterId, type ViewBox,
} from '@culinerity/core';
import { distanceText } from '../i18n/format';
import { keyOf, useT } from '../i18n/I18nProvider';
import { NearbyMapsLink } from './NearbyMapsLink';
import { PillButton } from './PillButton';
import { PriceKey, PriceLine, priceShape, type MarkTier } from './priceMarks';

interface Props {
  /** The tier name of each register on the page, for the key and a tapped dot. */
  registerNames: Partial<Record<RegisterId, string>>;
  dots: MapDot[];
  /** The person's position, held by the page for this view only. The map keeps nothing. */
  origin: { lat: number; lng: number; label?: string };
  /** Switch to the list and move focus to this checked place's row. */
  onShowInList: (placeId: string) => void;
}

// Sizes are fractions of the window width, so a dot is the same size on screen at every zoom.
const R_CHECKED = 0.015;
const R_UNCHECKED = 0.013;
const R_REGISTER = 0.014;
const R_YOU = 0.02;
const R_HIT = 0.062;
const NEAREST = 25;
const ZOOM_STEP = 0.6;

// Flat tones derived from the theme roles. Water is always the lighter, calmer tone and land the darker one:
// on the dark themes water is the surface and land the background; on the light themes water is the background
// and land a touch of ink. Marks (price group colours, accent) keep 3:1 or more against land and the inner councils.
const TONES = {
  '--map-water': 'light-dark(var(--bg), var(--surface))',
  '--map-land': 'light-dark(color-mix(in srgb, var(--ink) 12%, var(--bg)), var(--bg))',
  '--map-core': 'color-mix(in srgb, var(--ink) 20%, var(--bg))',
} as CSSProperties;

const ICON = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

const KIND_PATH: Record<PlaceKind, string> = {
  market: 'M3 10l1.5-5h15L21 10v1a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0zM5 14v6h14v-6',
  grocer: 'M4 10h16l-2 9H6zM9 10l3-6 3 6',
  'social-supermarket': 'M4 10h16l-2 9H6zM9 10l3-6 3 6',
  'co-op': 'M4 10h16l-2 9H6zM9 10l3-6 3 6',
  'community-meal': 'M3 11h18a9 9 0 01-18 0zM8 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4',
  'food-relief': 'M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z',
  takeaway: 'M6 8h12l1 12H5zM9 8a3 3 0 016 0',
  'cafe-restaurant': 'M3 11h18a9 9 0 01-18 0zM8 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4',
};

function KindIcon({ kind }: { kind: PlaceKind }) {
  return <svg viewBox="0 0 24 24" className="size-5 shrink-0" {...ICON}><path d={KIND_PATH[kind]} /></svg>;
}

/** One place: the price group gives colour and shape; the tier gives filled, outline, or outline with a centre dot. */
function Mark({ group, tier, x, y, r, line }: { group: PriceGroup; tier: MarkTier; x: number; y: number; r: number; line: number }) {
  const colour = `var(--price-${group})`;
  const filled = tier === 'checked';
  return (
    <>
      <path d={priceShape(group, x, y, r)} fill={filled ? colour : 'transparent'} stroke={filled ? 'var(--bg)' : colour} strokeWidth={line} strokeLinejoin="round" />
      {tier === 'register' && <circle cx={x} cy={y} r={r * 0.3} fill={colour} />}
    </>
  );
}

function Swatch({ tier }: { tier: MarkTier }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
      <circle cx={12} cy={12} r={tier === 'checked' ? 8 : 7} fill={tier === 'checked' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={tier === 'checked' ? 0 : 2.5} />
      {tier === 'register' && <circle cx={12} cy={12} r={2.5} fill="currentColor" />}
    </svg>
  );
}

function MapButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <PillButton variant="surface" size="icon" aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" className="size-5" {...ICON}>{children}</svg>
    </PillButton>
  );
}

/** Greater Melbourne drawn on the device from a bundled outline: no tiles, no request to any host. */
export function NearbyMap({ dots, origin, onShowInList, registerNames }: Props) {
  const t = useT();
  const youOn = isInsideMap(origin.lat, origin.lng);
  const checkedDots = useMemo(() => dots.filter((d) => d.checked), [dots]);
  const uncheckedDots = useMemo(() => dots.filter((d) => d.tier === 'unchecked'), [dots]);
  const registerDots = useMemo(() => dots.filter((d) => d.tier === 'register'), [dots]);
  const registerIds = (['census', 'liquor'] as const).filter((id) => registerDots.some((d) => d.register === id));
  // Tenancies in one building share a register point: fan each such group out (in dot radii), nearest first, so none hides another.
  const registerFan = useMemo(() => {
    const groups = new Map<string, MapDot[]>();
    for (const d of registerDots) groups.set(`${d.lat},${d.lng}`, [...(groups.get(`${d.lat},${d.lng}`) ?? []), d]);
    const out = new Map<string, { dx: number; dy: number }>();
    for (const g of groups.values()) fanOut(g.length).forEach((o, i) => out.set(g[i].id, o));
    return out;
  }, [registerDots]);
  const fit = useMemo(() => localViewBox(youOn ? origin : null, checkedDots, NEAREST), [checkedDots, origin, youOn]);
  const fitKey = `${fit.x}|${fit.y}|${fit.w}`;
  const [moved, setMoved] = useState<{ key: string; vb: ViewBox } | null>(null);
  const vb = moved && moved.key === fitKey ? moved.vb : fit;
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = dots.find((d) => d.id === pickedId) ?? null;
  const drag = useRef<{ x: number; y: number; vb: ViewBox; far: boolean } | null>(null);
  const wasDrag = useRef(false);

  const councils = useMemo(
    () => MAP_COUNCILS.map((c, i) => <path key={i} d={c.d} style={{ fill: c.core ? 'var(--map-core)' : 'var(--map-land)' }} stroke="var(--bg)" strokeWidth={1} vectorEffect="non-scaling-stroke" />),
    [],
  );

  const set = (next: ViewBox) => setMoved({ key: fitKey, vb: next });
  const zoom = (f: number) => set(zoomViewBox(vb, f));
  const pan = (fx: number, fy: number) => set(panViewBox(vb, vb.w * fx, vb.h * fy));

  const onKeyDown = (e: KeyboardEvent) => {
    const step = 0.2;
    const map: Record<string, () => void> = {
      ArrowLeft: () => pan(-step, 0), ArrowRight: () => pan(step, 0), ArrowUp: () => pan(0, -step), ArrowDown: () => pan(0, step),
      '+': () => zoom(ZOOM_STEP), '=': () => zoom(ZOOM_STEP), '-': () => zoom(1 / ZOOM_STEP),
    };
    const act = map[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    wasDrag.current = false;
    drag.current = { x: e.clientX, y: e.clientY, vb, far: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.far && Math.hypot(dx, dy) < 5) return;
    d.far = true;
    wasDrag.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.min(rect.width, rect.height * (MAP_VIEWBOX.w / MAP_VIEWBOX.h)) || 1;
    const k = d.vb.w / px;
    set(panViewBox(d.vb, -dx * k, -dy * k));
  };
  const endDrag = () => { drag.current = null; };

  const inView = countInView(vb, dots);
  const places = inView === dots.length ? t('map.count', { n: dots.length }) : t('map.countOf', { n: inView, total: dots.length });
  const you = youOn ? `. ${origin.label ? t('map.youHereMiddle', { label: origin.label }) : t('map.youHere')}` : '';
  const viewBox = `${vb.x} ${vb.y} ${vb.w} ${vb.h}`;
  const you2 = youOn ? projectPoint(origin.lat, origin.lng) : null;
  const rC = dotRadius(vb, R_CHECKED);
  const rU = dotRadius(vb, R_UNCHECKED);
  const rR = dotRadius(vb, R_REGISTER);
  const rY = dotRadius(vb, R_YOU);
  const line = dotRadius(vb, 0.003);
  const ringLine = dotRadius(vb, 0.005);
  const rings = ringsVisible(vb);
  const fs = dotRadius(vb, 0.032);

  return (
    <div className="grid gap-3">
      <div onKeyDown={onKeyDown} className="relative">
        <div
          className="relative mx-auto max-h-[70vh] w-full touch-pan-y overflow-hidden rounded-[2rem] select-none"
          style={{ ...TONES, aspectRatio: `${MAP_VIEWBOX.w} / ${MAP_VIEWBOX.h}`, background: 'var(--map-water)', cursor: 'grab' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
        >
          <svg role="img" aria-label={places + you} viewBox={viewBox} className="absolute inset-0 size-full">
            {councils}
            {rings && uncheckedDots.map((d) => {
              const { x, y } = projectPoint(d.lat, d.lng);
              return (
                <g
                  key={d.id} data-dot="unchecked" data-price={d.price.group} data-x={x} data-y={y} data-r={rU} aria-hidden="true"
                  onClick={() => { if (!wasDrag.current) setPickedId(d.id); }}
                >
                  <Mark group={d.price.group} tier="unchecked" x={x} y={y} r={rU} line={ringLine} />
                </g>
              );
            })}
            {rings && registerDots.map((d) => {
              const p = projectPoint(d.lat, d.lng);
              const o = registerFan.get(d.id) ?? { dx: 0, dy: 0 };
              const x = p.x + o.dx * rR;
              const y = p.y + o.dy * rR;
              return (
                <g
                  key={d.id} data-dot="register" data-price={d.price.group} data-x={x} data-y={y} data-r={rR} aria-hidden="true"
                  onClick={() => { if (!wasDrag.current) setPickedId(d.id); }}
                >
                  <Mark group={d.price.group} tier="register" x={x} y={y} r={rR} line={ringLine} />
                </g>
              );
            })}
            {picked && (() => {
              const base = projectPoint(picked.lat, picked.lng);
              const o = registerFan.get(picked.id) ?? { dx: 0, dy: 0 };
              const x = base.x + o.dx * rR;
              const y = base.y + o.dy * rR;
              return <circle data-testid="map-selected" cx={x} cy={y} r={rC * 2} fill="none" stroke="var(--ink)" strokeWidth={line * 1.5} aria-hidden="true" />;
            })()}
          </svg>
          <svg role="group" aria-label={t('map.places')} viewBox={viewBox} className="pointer-events-none absolute inset-0 size-full">
            {checkedDots.map((d) => {
              const { x, y } = projectPoint(d.lat, d.lng);
              const label = `${d.name}, ${t(keyOf('price.group', d.price.group))}, ${distanceText(t, d.metres)}`;
              return (
                <g
                  key={d.id} data-dot="checked" data-price={d.price.group} data-x={x} data-y={y} data-r={rC} role="button" tabIndex={0} aria-label={label} aria-pressed={pickedId === d.id}
                  className="group pointer-events-auto cursor-pointer outline-none"
                  onClick={() => setPickedId(d.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setPickedId(d.id); } }}
                >
                  <circle cx={x} cy={y} r={dotRadius(vb, R_HIT)} fill="transparent" />
                  <circle cx={x} cy={y} r={rC * 2} fill="none" stroke="var(--ink)" strokeWidth={line * 1.5} className="opacity-0 group-focus-visible:opacity-100" />
                  <Mark group={d.price.group} tier="checked" x={x} y={y} r={rC} line={line} />
                </g>
              );
            })}
            {you2 && (
              <g data-testid="map-you" aria-hidden="true">
                <circle cx={you2.x} cy={you2.y} r={rY * 1.9} fill="none" stroke="var(--ink)" strokeWidth={ringLine} />
                <circle cx={you2.x} cy={you2.y} r={rY} fill="var(--accent)" stroke="var(--bg)" strokeWidth={ringLine} />
                {you2.y + rY * 1.9 + fs * 1.3 < vb.y + vb.h && (
                  <text
                    data-testid="map-you-label" x={you2.x} y={you2.y + rY * 1.9 + fs} textAnchor="middle" fontSize={fs} fontWeight={700}
                    fill="var(--ink)" stroke="var(--bg)" strokeWidth={fs * 0.28} paintOrder="stroke"
                  >{t('map.you')}</text>
                )}
              </g>
            )}
          </svg>
        </div>
        <div className="absolute end-3 bottom-3 grid gap-2">
          <MapButton label={t('map.zoomIn')} onClick={() => zoom(ZOOM_STEP)}><path d="M12 5v14M5 12h14" /></MapButton>
          <MapButton label={t('map.zoomOut')} onClick={() => zoom(1 / ZOOM_STEP)}><path d="M5 12h14" /></MapButton>
          <MapButton label={t('map.whole')} onClick={() => set({ ...MAP_VIEWBOX })}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></MapButton>
        </div>
      </div>

      <ul aria-label={t('map.legend')} className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {checkedDots.length > 0 && <li className="flex items-center gap-1.5"><Swatch tier="checked" />{t('map.places')}</li>}
        {uncheckedDots.length > 0 && <li className="flex items-center gap-1.5"><Swatch tier="unchecked" />{t('map.notChecked')}</li>}
        {registerIds.map((id) => <li key={id} className="flex items-center gap-1.5"><Swatch tier="register" />{registerNames[id]}</li>)}
      </ul>

      <PriceKey compact />

      <div aria-live="polite" className="empty:hidden">
        {picked && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="flex min-w-0 items-center gap-2 text-base font-semibold">
              {picked.kind ? <KindIcon kind={picked.kind} /> : <span aria-hidden="true" className="size-3 shrink-0 rounded-full border-2 border-ink" />}
              <span className="break-words">{picked.name}</span>
              {picked.tier === 'register'
                ? <span className="sr-only">{registerNames[picked.register ?? 'census']}</span>
                : <span className="sr-only">{picked.kind ? t(keyOf('place.kind', picked.kind)) : t('map.notChecked')}</span>}
              <span className="shrink-0 font-normal text-muted">{distanceText(t, picked.metres)}</span>
            </p>
            <PriceLine info={picked.price} tier={picked.tier} />
            <div className="flex flex-wrap items-center gap-2">
              <NearbyMapsLink name={picked.name} address={picked.address} />
              {picked.checked && <PillButton variant="surface" className="mt-1" onClick={() => onShowInList(picked.id)}>{t('map.showInList')}</PillButton>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import {
  MAP_COUNCILS, MAP_VIEWBOX, MIN_ZOOM_WIDTH, clusterDots, countInView, dotRadius, fanOut, isInsideMap, localViewBox, panViewBox, projectPoint, ringsVisible, zoomToDots, zoomViewBox, youLabelSpot,
  type DotCluster, type MapDot, type PlacedDot, type PlaceKind, type PriceGroup, type RegisterId, type ViewBox, type BulkKind,
} from '@culinerity/core';
import { distanceText } from '../i18n/format';
import { keyOf, useT } from '../i18n/I18nProvider';
import { NearbyMapsLink } from './NearbyMapsLink';
import { PillButton } from './PillButton';
import { BulkKindGlyph } from './placeIcons';
import { PriceLine, priceShape, type MarkTier } from './priceMarks';

interface Props {
  /** The tier name of each register on the page, for the key and a tapped dot. */
  registerNames: Partial<Record<RegisterId, string>>;
  /** Each register's source and licence line, shown under the map. */
  registerSources: Partial<Record<RegisterId, string>>;
  dots: MapDot[];
  /** The person's position, held by the page for this view only. The map keeps nothing. */
  origin: { lat: number; lng: number; label?: string };
  /** The checked places the opening view is fitted to, nearest first: those before the price pills, so a tap on one does not move the map. */
  frame: ReadonlyArray<{ lat: number; lng: number }>;
  /** Switch to the list and move focus to this checked place's row. */
  onShowInList: (placeId: string) => void;
  /** "Follow me", where the platform can watch the position. `held`: a followed position is in use, so the frame stays put. */
  follow?: { on: boolean; held: boolean; toggle: () => void };
}

// Sizes are fractions of the window width, so a dot is the same size on screen at every zoom.
const R_CHECKED = 0.015;
const R_UNCHECKED = 0.013;
const R_REGISTER = 0.014;
const R_YOU = 0.02;
const R_HIT = 0.062;
const NEAREST = 25;
const ZOOM_STEP = 0.6;
// Clustering is in screen pixels. A bubble is a 44px target; the gap keeps two bubbles from overlapping.
const CLUSTER_CELL_PX = 48;
const CLUSTER_GAP_PX = 44;
/** Past this many marks, an unclustered (closest) view draws only those in or near the window. */
const DRAW_ALL = 1500;
/** The map's width until it has been measured. */
const DEFAULT_MAP_PX = 360;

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

/** A bubble's radius in screen px: three figures need a little more room. */
const bubbleRadius = (n: number) => (n > 99 ? 19 : 16);

/** Several places: a round bubble with the count, carrying the mark of the cheapest group inside. `px` is one screen pixel. */
function Bubble({ cluster, px, onOpen, offScreen }: { cluster: DotCluster; px: number; onOpen: () => void; offScreen: boolean }) {
  const t = useT();
  const { x, y, cheapest, dots } = cluster;
  const n = dots.length;
  const r = bubbleRadius(n) * px;
  return (
    <g
      data-dot="cluster" data-price={cheapest} data-count={n} data-x={x} data-y={y} role="button" tabIndex={offScreen ? -1 : 0}
      aria-label={t('map.cluster', { n, group: t(keyOf('price.group', cheapest)), distance: distanceText(t, cluster.metres) })}
      className="group pointer-events-auto cursor-pointer outline-none"
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onOpen(); } }}
    >
      <circle cx={x} cy={y} r={22 * px} fill="transparent" />
      <circle cx={x} cy={y} r={r + 4 * px} fill="none" stroke="var(--ink)" strokeWidth={2 * px} className="opacity-0 group-focus-visible:opacity-100" />
      <circle cx={x} cy={y} r={r} fill="var(--ink)" stroke="var(--bg)" strokeWidth={2 * px} />
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={13 * px} fontWeight={700} fill="var(--bg)">{n}</text>
      <circle cx={x + r * 0.75} cy={y - r * 0.75} r={8.5 * px} fill="var(--bg)" />
      <path d={priceShape(cheapest, x + r * 0.75, y - r * 0.75, 5 * px)} fill={`var(--price-${cheapest})`} />
    </g>
  );
}

function MapButton({ label, onClick, active, zoomIn, children }: { label: string; onClick: () => void; active?: boolean; zoomIn?: boolean; children: ReactNode }) {
  return (
    <PillButton variant={active ? 'primary' : 'surface'} size="icon" aria-label={label} data-zoom-in={zoomIn || undefined} onClick={onClick}>
      <svg viewBox="0 0 24 24" className="size-5" {...ICON}>{children}</svg>
    </PillButton>
  );
}

/** Greater Melbourne drawn on the device from a bundled outline: no tiles, no request to any host. */
export function NearbyMap({ dots, origin, frame, onShowInList, registerNames, registerSources, follow }: Props) {
  const t = useT();
  const youOn = isInsideMap(origin.lat, origin.lng);
  const registerIds = (['census', 'liquor'] as const).filter((id) => dots.some((d) => d.register === id));
  // Places at one point (tenancies in one building) fan out, in dot radii, so none hides another.
  const fan = useMemo(() => {
    const groups = new Map<string, MapDot[]>();
    for (const d of dots) groups.set(`${d.lat},${d.lng}`, [...(groups.get(`${d.lat},${d.lng}`) ?? []), d]);
    const out = new Map<string, { dx: number; dy: number }>();
    for (const g of groups.values()) fanOut(g.length).forEach((o, i) => out.set(g[i].id, o));
    return out;
  }, [dots]);
  const fit = useMemo(() => localViewBox(youOn ? origin : null, frame, NEAREST), [frame, origin, youOn]);
  const fitKey = `${fit.x}|${fit.y}|${fit.w}`;
  const [moved, setMoved] = useState<{ key: string; vb: ViewBox } | null>(null);
  // While a followed position is in use the frame is not refitted at each step; it pans only when You would leave it.
  const held = follow?.held ?? false;
  const key = held ? 'followed' : fitKey;
  const lastVb = useRef<ViewBox | null>(null);
  const vb = moved && moved.key === key ? moved.vb : (held && lastVb.current) || fit;
  lastVb.current = vb;
  useEffect(() => {
    if (!held || !youOn) return;
    const p = projectPoint(origin.lat, origin.lng);
    const inset = (from: number, size: number, at: number) => at > from + size * 0.15 && at < from + size * 0.85;
    const seen = inset(vb.x, vb.w, p.x) && inset(vb.y, vb.h, p.y);
    setMoved({ key: 'followed', vb: seen ? vb : panViewBox(vb, p.x - vb.x - vb.w / 2, p.y - vb.y - vb.h / 2) });
    // Only a new position moves the frame, never the person's own panning and zooming.
  }, [held, origin]);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = dots.find((d) => d.id === pickedId) ?? null;
  const mapBox = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [mapPx, setMapPx] = useState(DEFAULT_MAP_PX);
  /** The box's width over its height, over the map's own: above 1 the box shows more map at the sides, below 1 above and below. */
  const [stretch, setStretch] = useState(1);
  useLayoutEffect(() => {
    const el = mapBox.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      setMapPx(Math.min(width, height * (MAP_VIEWBOX.w / MAP_VIEWBOX.h)) || DEFAULT_MAP_PX);
      setStretch((width / height) * (MAP_VIEWBOX.h / MAP_VIEWBOX.w) || 1);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const drag = useRef<{ x: number; y: number; vb: ViewBox; far: boolean } | null>(null);
  const wasDrag = useRef(false);

  const councils = useMemo(
    () => MAP_COUNCILS.map((c, i) => <path key={i} d={c.d} style={{ fill: c.core ? 'var(--map-core)' : 'var(--map-land)' }} stroke="var(--bg)" strokeWidth={1} vectorEffect="non-scaling-stroke" />),
    [],
  );

  const set = (next: ViewBox) => setMoved({ key, vb: next });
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
  const rY = dotRadius(vb, R_YOU);
  const line = dotRadius(vb, 0.003);
  const ringLine = dotRadius(vb, 0.005);
  const rings = ringsVisible(vb);
  const fs = dotRadius(vb, 0.032);
  const radius = { checked: dotRadius(vb, R_CHECKED), unchecked: dotRadius(vb, R_UNCHECKED), register: dotRadius(vb, R_REGISTER) };
  const rC = radius.checked;
  const px = vb.w / mapPx;
  const clustering = vb.w > MIN_ZOOM_WIDTH;
  // Food support is drawn at every zoom; other not-checked places only once the frame is close enough to read them.
  const placed = useMemo(
    () => dots.filter((d) => d.checked || rings || d.price.group === 'support').map((d): PlacedDot => ({ ...projectPoint(d.lat, d.lng), dot: d })),
    [dots, rings],
  );
  const grouped = useMemo(
    () => (clustering ? clusterDots(placed, CLUSTER_CELL_PX * px, CLUSTER_GAP_PX * px, pickedId ?? undefined, youOn ? [projectPoint(origin.lat, origin.lng)] : []) : null),
    [placed, clustering, px, pickedId, youOn, origin],
  );
  const clusters = grouped?.clusters ?? [];
  const nearView = (p: PlacedDot) => p.x > vb.x - vb.w / 2 && p.x < vb.x + vb.w * 1.5 && p.y > vb.y - vb.h / 2 && p.y < vb.y + vb.h * 1.5;
  const singles = grouped?.singles ?? (placed.length > DRAW_ALL ? placed.filter(nearView) : placed);
  // Drawn but not on screen: such a mark or bubble is left out of the tab order.
  const overX = (vb.w * (Math.max(stretch, 1) - 1)) / 2;
  const overY = (vb.h * (Math.max(1 / stretch, 1) - 1)) / 2;
  const offScreen = (p: { x: number; y: number }) => p.x < vb.x - overX || p.x > vb.x + vb.w + overX || p.y < vb.y - overY || p.y > vb.y + vb.h + overY;
  /** Where a single mark is drawn. */
  const spot = (d: MapDot, p: { x: number; y: number }) => {
    const o = fan.get(d.id) ?? { dx: 0, dy: 0 };
    return { x: p.x + o.dx * radius[d.tier], y: p.y + o.dy * radius[d.tier] };
  };
  const onTop = singles.filter((s) => s.dot.price.group === 'support').sort((a, b) => b.dot.metres - a.dot.metres);
  const below = singles.filter((s) => s.dot.price.group !== 'support');

  // The word is moved off the bubbles and marks. Its width is a generous guess from its length: SVG text is not measured.
  const youWord = t('map.you');
  const youSpot = you2 && youLabelSpot(
    you2, rY * 1.9, fs * (0.65 * [...youWord].length + 0.4), fs * 1.2,
    [...clusters.map((c) => ({ x: c.x, y: c.y, r: bubbleRadius(c.dots.length) * px })), ...singles.map((s) => ({ ...spot(s.dot, s), r: radius[s.dot.tier] }))],
    vb,
  );

  const openCluster = (c: DotCluster) => {
    if (wasDrag.current) return;
    set(zoomToDots(vb, c.dots));
    // The bubble is about to go: keep the keyboard on the map.
    controls.current?.querySelector<HTMLButtonElement>('[data-zoom-in]')?.focus();
  };
  const checkedMark = ({ dot: d, ...p }: PlacedDot) => {
    const { x, y } = spot(d, p);
    const label = `${d.name}, ${t(keyOf('price.group', d.price.group))}, ${distanceText(t, d.metres)}`;
    return (
      <g
        key={d.id} data-dot="checked" data-price={d.price.group} data-x={x} data-y={y} data-r={rC} role="button" tabIndex={offScreen({ x, y }) ? -1 : 0} aria-label={label} aria-pressed={pickedId === d.id}
        className="group pointer-events-auto cursor-pointer outline-none"
        onClick={() => setPickedId(d.id)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setPickedId(d.id); } }}
      >
        <circle cx={x} cy={y} r={dotRadius(vb, R_HIT)} fill="transparent" />
        <circle cx={x} cy={y} r={rC * 2} fill="none" stroke="var(--ink)" strokeWidth={line * 1.5} className="opacity-0 group-focus-visible:opacity-100" />
        <Mark group={d.price.group} tier="checked" x={x} y={y} r={rC} line={line} />
      </g>
    );
  };
  /** A not-checked or register mark: pointer only, hidden from assistive tech (the list has them). */
  const ringMark = ({ dot: d, ...p }: PlacedDot) => {
    const { x, y } = spot(d, p);
    return (
      <g
        key={d.id} data-dot={d.tier} data-price={d.price.group} data-x={x} data-y={y} data-r={radius[d.tier]} aria-hidden="true"
        className="pointer-events-auto"
        onClick={() => { if (!wasDrag.current) setPickedId(d.id); }}
      >
        <Mark group={d.price.group} tier={d.tier} x={x} y={y} r={radius[d.tier]} line={ringLine} />
      </g>
    );
  };

  return (
    <div className="grid gap-3">
      <div onKeyDown={onKeyDown} className="relative">
        <div
          ref={mapBox}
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
            {below.filter((s) => !s.dot.checked).map(ringMark)}
            {picked && (() => {
              const { x, y } = spot(picked, projectPoint(picked.lat, picked.lng));
              return <circle data-testid="map-selected" cx={x} cy={y} r={rC * 2} fill="none" stroke="var(--ink)" strokeWidth={line * 1.5} aria-hidden="true" />;
            })()}
          </svg>
          <svg role="group" aria-label={t('map.places')} viewBox={viewBox} className="pointer-events-none absolute inset-0 size-full">
            {[
              ...below.filter((s) => s.dot.checked).map((s) => ({ metres: s.dot.metres, el: checkedMark(s) })),
              ...clusters.map((c) => ({ metres: c.metres, el: <Bubble key={`cluster-${c.dots[0].id}`} cluster={c} px={px} onOpen={() => openCluster(c)} offScreen={offScreen(c)} /> })),
            ].sort((a, b) => a.metres - b.metres).map((x) => x.el)}
            {onTop.map((s) => (s.dot.checked ? checkedMark(s) : ringMark(s)))}
            {you2 && (
              <g data-testid="map-you" aria-hidden="true">
                <circle cx={you2.x} cy={you2.y} r={rY * 1.9} fill="none" stroke="var(--ink)" strokeWidth={ringLine} />
                <circle cx={you2.x} cy={you2.y} r={rY} fill="var(--accent)" stroke="var(--bg)" strokeWidth={ringLine} />
                {youSpot && (
                  <text
                    data-testid="map-you-label" x={youSpot.x} y={youSpot.y + fs * 0.4} textAnchor="middle" fontSize={fs} fontWeight={700}
                    fill="var(--ink)" stroke="var(--bg)" strokeWidth={fs * 0.28} paintOrder="stroke"
                  >{youWord}</text>
                )}
              </g>
            )}
          </svg>
        </div>
        <div ref={controls} className="absolute end-3 bottom-3 grid gap-2">
          {follow && (
            <MapButton label={t(follow.on ? 'follow.stopLabel' : 'follow.start')} active={follow.on} onClick={follow.toggle}>
              {follow.on ? <rect x="7" y="7" width="10" height="10" rx="2" /> : <><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="1.5" /></>}
            </MapButton>
          )}
          <MapButton zoomIn label={t('map.zoomIn')} onClick={() => zoom(ZOOM_STEP)}><path d="M12 5v14M5 12h14" /></MapButton>
          <MapButton label={t('map.zoomOut')} onClick={() => zoom(1 / ZOOM_STEP)}><path d="M5 12h14" /></MapButton>
          <MapButton label={t('map.whole')} onClick={() => set({ ...MAP_VIEWBOX })}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></MapButton>
        </div>
      </div>

      {clusters.length > 0 && <p className="text-sm text-muted">{t('map.clusterKey')}</p>}

      <ul aria-label={t('map.legend')} className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {dots.some((d) => d.tier === 'checked') && <li className="flex items-center gap-1.5"><Swatch tier="checked" />{t('map.places')}</li>}
        {dots.some((d) => d.tier === 'unchecked') && <li className="flex items-center gap-1.5"><Swatch tier="unchecked" />{t('map.notChecked')}</li>}
        {registerIds.map((id) => <li key={id} className="flex items-center gap-1.5"><Swatch tier="register" />{registerNames[id]}</li>)}
      </ul>

      <ul aria-label={t('map.credits')} className="grid gap-1 text-xs text-pretty text-muted">
        <li>{t('map.creditOutline')}</li>
        {dots.some((d) => d.tier === 'unchecked') && <li>{t('map.creditBulk')}</li>}
        {registerIds.map((id) => <li key={id}>{registerSources[id]}</li>)}
      </ul>

      <div aria-live="polite" className="empty:hidden">
        {picked && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="flex min-w-0 items-center gap-2 text-base font-semibold">
              {picked.kind ? (picked.kind in KIND_PATH ? <KindIcon kind={picked.kind as PlaceKind} /> : <BulkKindGlyph kind={picked.kind as BulkKind} />) : <span aria-hidden="true" className="size-3 shrink-0 rounded-full border-2 border-ink" />}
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

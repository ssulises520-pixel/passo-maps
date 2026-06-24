import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import logoSrc from "../assets/logo.png";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Passo Maps — Navegación segura CDMX" },
      { name: "description", content: "App de navegación segura para mujeres y personas con discapacidad en Ciudad de México." },
    ],
    links: [
      { rel: "stylesheet", href: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" },
    ],
  }),
  component: SafeRoute,
});

// Predefined CDMX locations
const LOCATIONS: Record<string, [number, number]> = {
  "Metro Insurgentes": [19.4239, -99.1631],
  "Metro Balderas": [19.4274, -99.1490],
  "Glorieta de los Insurgentes": [19.4233, -99.1635],
  "Av. Chapultepec": [19.4205, -99.1580],
  "Zona Rosa": [19.4270, -99.1660],
  "Metro Hidalgo": [19.4380, -99.1450],
  "Polanco": [19.4355, -99.1971],
};

const QUICK_SUGGESTIONS = ["Metro Hidalgo", "Zona Rosa", "Polanco"] as const;

type NominatimResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

const DANGER_ZONES: { pos: [number, number]; label: string }[] = [
  { pos: [19.4280, -99.1560], label: "Acoso reportado (3 incidentes)" },
  { pos: [19.4250, -99.1600], label: "Luminaria rota" },
  { pos: [19.4300, -99.1520], label: "Zona insegura nocturna" },
];

const INCIDENT_OPTIONS = ["Acoso", "Luminaria rota", "Obstáculo en banqueta", "Zona insegura", "Persona desaparecida", "Otro:"];

// Heatmap points por alcaldía — cobertura uniforme de CDMX
const HEAT_POINTS: [number, number, number][] = [
  [19.4326, -99.1332, 1.0], [19.4400, -99.1400, 0.98],
  [19.4450, -99.1150, 0.97], [19.4280, -99.1200, 0.96],
  [19.4200, -99.1350, 0.95], [19.4350, -99.1450, 0.95],
  [19.4380, -99.1280, 0.94], [19.4500, -99.1450, 0.93],
  [19.4420, -99.1380, 0.92], [19.4100, -99.1300, 0.90],
  [19.4200, -99.1100, 0.88], [19.4050, -99.1200, 0.87],
  [19.3650, -99.0900, 0.88], [19.3750, -99.0750, 0.86],
  [19.3550, -99.0650, 0.84], [19.3850, -99.0850, 0.85],
  [19.3700, -99.1050, 0.82], [19.3450, -99.0800, 0.80],
  [19.4850, -99.1200, 0.82], [19.4750, -99.1050, 0.81],
  [19.5000, -99.1100, 0.80], [19.4700, -99.0900, 0.78],
  [19.4950, -99.1300, 0.79], [19.4600, -99.1050, 0.77],
  [19.4250, -99.1050, 0.75], [19.4150, -99.0950, 0.74],
  [19.4350, -99.0950, 0.73], [19.4100, -99.1050, 0.72],
  [19.3950, -99.1100, 0.70], [19.4050, -99.1050, 0.69],
  [19.3900, -99.1000, 0.68], [19.4000, -99.0950, 0.67],
  [19.4600, -99.1500, 0.65], [19.4700, -99.1600, 0.63],
  [19.4500, -99.1600, 0.64], [19.4800, -99.1450, 0.62],
  [19.3900, -99.1600, 0.60], [19.3850, -99.1700, 0.58],
  [19.3950, -99.1500, 0.59], [19.3800, -99.1550, 0.56],
  [19.4850, -99.1850, 0.50], [19.4950, -99.1750, 0.48],
  [19.4750, -99.1950, 0.49], [19.5000, -99.1900, 0.46],
  [19.4300, -99.1950, 0.40], [19.4400, -99.2050, 0.38],
  [19.4200, -99.2000, 0.39], [19.4450, -99.1850, 0.37],
  [19.3600, -99.2000, 0.38], [19.3700, -99.2100, 0.36],
  [19.3500, -99.1900, 0.37], [19.3450, -99.2050, 0.34],
  [19.3450, -99.1650, 0.28], [19.3550, -99.1750, 0.26],
  [19.3350, -99.1600, 0.27], [19.3500, -99.1550, 0.24],
  [19.3000, -99.1700, 0.22], [19.2900, -99.1600, 0.21],
  [19.3100, -99.1800, 0.23], [19.2800, -99.1700, 0.20],
  [19.2900, -99.0100, 0.30], [19.3000, -99.0200, 0.28],
  [19.2800, -99.0050, 0.26], [19.3100, -99.0300, 0.25],
  [19.3200, -99.2400, 0.14], [19.3100, -99.2300, 0.12],
  [19.3300, -99.2500, 0.13], [19.3000, -99.2350, 0.11],
  [19.3600, -99.2800, 0.10], [19.3700, -99.2700, 0.10],
  [19.3500, -99.2700, 0.09], [19.3400, -99.2600, 0.08],
  [19.2650, -99.1050, 0.18], [19.2750, -99.0950, 0.16],
  [19.2550, -99.1150, 0.17], [19.2800, -99.1100, 0.15],
  [19.1900, -99.0200, 0.07], [19.2000, -99.0300, 0.07],
  [19.1800, -99.0100, 0.06], [19.2100, -99.0400, 0.06],
];

type AlertCategory = "seguridad" | "infraestructura" | "personas" | "comunidad";

type AlertPoint = {
  id: string;
  category: AlertCategory;
  subcategory: string;
  emoji: string;
  color: string;
  pos: [number, number];
  title: string;
  desc: string;
  time: string;
  pulse?: boolean;
  special?: "desaparecida";
};

const CATEGORY_META: Record<AlertCategory, { label: string; dot: string }> = {
  seguridad:       { label: "Seguridad",       dot: "🔴" },
  infraestructura: { label: "Infraestructura", dot: "🟡" },
  personas:        { label: "Personas",        dot: "🟣" },
  comunidad:       { label: "Comunidad",       dot: "🔵" },
};

const ALERT_POINTS: AlertPoint[] = [
  { id: "s1", category: "seguridad",       subcategory: "Zona insegura nocturna", emoji: "⚠️",  color: "#ef4444", pos: [19.4280, -99.1380], title: "Zona insegura nocturna",          desc: "Tepito — alto riesgo nocturno",               time: "hace 1h" },
  { id: "s2", category: "seguridad",       subcategory: "Acoso reportado",        emoji: "🚨",  color: "#f97316", pos: [19.4150, -99.1680], title: "Acoso reportado",                  desc: "Reporte hace 20 min",                         time: "hace 20 min" },
  { id: "s3", category: "seguridad",       subcategory: "Robo frecuente",         emoji: "💰",  color: "#dc2626", pos: [19.4320, -99.1330], title: "Robo frecuente",                   desc: "3 reportes esta semana",                      time: "hace 3 días" },
  { id: "i1", category: "infraestructura", subcategory: "Luminaria rota",         emoji: "💡",  color: "#eab308", pos: [19.4200, -99.1520], title: "Luminaria rota",                   desc: "Sin luz desde hace 3 días",                   time: "hace 3 días" },
  { id: "i2", category: "infraestructura", subcategory: "Bache peligroso",        emoji: "🕳️", color: "#ca8a04", pos: [19.4100, -99.1600], title: "Bache peligroso",                  desc: "Peligroso para ciclistas",                    time: "hace 5 días" },
  { id: "i3", category: "infraestructura", subcategory: "Rampa inaccesible",      emoji: "♿",  color: "#f97316", pos: [19.4250, -99.1750], title: "Rampa inaccesible",                desc: "Rampa bloqueada por obra",                    time: "hace 2 días" },
  { id: "p1", category: "personas",        subcategory: "Persona desaparecida",   emoji: "👤",  color: "#a855f7", pos: [19.4180, -99.1450], title: "Persona desaparecida",             desc: "Mujer, 28 años, vista por última vez aquí",  time: "hace 2h",    pulse: true, special: "desaparecida" },
  { id: "p2", category: "personas",        subcategory: "Persona vulnerable",     emoji: "🆘",  color: "#9333ea", pos: [19.4350, -99.1280], title: "Persona en situación vulnerable",  desc: "Persona mayor necesita ayuda",                time: "hace 30 min" },
  { id: "c1", category: "comunidad",       subcategory: "Punto de ayuda",         emoji: "✅",  color: "#22c55e", pos: [19.4300, -99.1900], title: "Punto de ayuda verificado",        desc: "Cruz Roja — 24 hrs",                          time: "verificado" },
  { id: "c2", category: "comunidad",       subcategory: "Comercio seguro",        emoji: "🏪",  color: "#16a34a", pos: [19.4150, -99.1700], title: "Comercio seguro abierto",          desc: "Farmacia abierta",                            time: "ahora" },
];


type Comment = {
  id: string;
  user: string;
  message: string;
  type: "acoso" | "luminaria" | "obstaculo";
  minutesAgo: number;
};

const INITIAL_COMMENTS: Comment[] = [
  { id: "1", user: "Usuario_4521", message: "Acoso por parte de un sujeto cerca del metro Insurgentes. Mucho cuidado al salir.", type: "acoso", minutesAgo: 2 },
  { id: "2", user: "Usuario_8821", message: "Luminaria fundida en la esquina de Chapultepec y Génova. Muy oscuro.", type: "luminaria", minutesAgo: 5 },
  { id: "3", user: "Usuario_3310", message: "Banqueta rota cerca de Zona Rosa, peligroso para silla de ruedas.", type: "obstaculo", minutesAgo: 12 },
  { id: "4", user: "Usuario_7702", message: "Grupo de hombres siguiendo a una chica por Av. Insurgentes, ya reporté al 911.", type: "acoso", minutesAgo: 18 },
  { id: "5", user: "Usuario_1145", message: "Obstrucción de obras sin señalización en Balderas. Tomen ruta alterna.", type: "obstaculo", minutesAgo: 27 },
];

const TYPE_ICON: Record<Comment["type"], string> = {
  acoso: "🔴",
  luminaria: "🟡",
  obstaculo: "🔵",
};

type TransportMode = "walk" | "bike" | "bus" | "metro" | "car";
const TRANSPORT_MODES: {
  id: TransportMode;
  icon: string;
  label: string;
  minutes: number;
  km: number;
  note?: string;
}[] = [
  { id: "walk", icon: "🚶", label: "A pie", minutes: 38, km: 2.8 },
  { id: "bike", icon: "🚲", label: "Bici", minutes: 14, km: 2.8, note: "🟢 Ciclovía disponible en este tramo" },
  { id: "bus", icon: "🚌", label: "Bus", minutes: 22, km: 3.2, note: "⚠️ Verifica accesibilidad en estación" },
  { id: "metro", icon: "🚇", label: "Metro", minutes: 11, km: 4.1, note: "⚠️ Verifica accesibilidad en estación" },
  { id: "car", icon: "🚗", label: "Auto", minutes: 9, km: 3.0 },
];

const TIME_SLOTS: { label: string; risk: number; desc: string; color: string; hours: number[] }[] = [
  { label: "🌅 6am–9am",  risk: 22, desc: "Flujo peatonal alto, comercios abriendo",  color: "#22c55e", hours: [6,7,8] },
  { label: "☀️ 9am–1pm",  risk: 15, desc: "Hora más segura, máxima actividad",         color: "#4ade80", hours: [9,10,11,12] },
  { label: "🌤️ 1pm–6pm",  risk: 28, desc: "Riesgo moderado, mantén atención",          color: "#eab308", hours: [13,14,15,16,17] },
  { label: "🌆 6pm–9pm",  risk: 45, desc: "Aumentan robos al salir del trabajo",       color: "#f97316", hours: [18,19,20] },
  { label: "🌙 9pm–12am", risk: 68, desc: "Evita calles secundarias",                  color: "#ef4444", hours: [21,22,23] },
  { label: "🌑 12am–6am", risk: 85, desc: "Riesgo muy alto, usa transporte seguro",    color: "#dc2626", hours: [0,1,2,3,4,5] },
];

type OsrmStep = {
  maneuver: { type: string; modifier?: string };
  name: string;
  distance: number;
  duration: number;
};
type RouteMeta = { distance: number; duration: number };

const SPEED_MS: Record<TransportMode, number> = {
  walk:  5  / 3.6,
  bike:  15 / 3.6,
  car:   40 / 3.6,
  bus:   20 / 3.6,
  metro: 40 / 3.6,
};

const buildInstruction = (step: OsrmStep): string => {
  const street = step.name || "la calle";
  const { type, modifier: mod } = step.maneuver;
  if (type === "arrive") return "Has llegado a tu destino. Viaje seguro.";
  if (type === "depart") return `Sal hacia ${street}`;
  if (type === "turn") {
    if (mod === "right" || mod === "sharp right") return `Gira a la derecha en ${street}`;
    if (mod === "left"  || mod === "sharp left")  return `Gira a la izquierda en ${street}`;
    if (mod === "slight right") return `Gira ligeramente a la derecha hacia ${street}`;
    if (mod === "slight left")  return `Gira ligeramente a la izquierda hacia ${street}`;
    if (mod === "uturn") return `Da la vuelta y continúa por ${street}`;
  }
  if (type === "roundabout" || type === "rotary") return `En la glorieta, continúa hacia ${street}`;
  if (type === "fork") {
    if (mod === "right") return `En el cruce, ve por la derecha hacia ${street}`;
    if (mod === "left")  return `En el cruce, ve por la izquierda hacia ${street}`;
  }
  if (type === "merge") return `Incorpórate al carril hacia ${street}`;
  if (type === "new name") return `Continúa recto, ahora por ${street}`;
  return `Continúa recto por ${street}`;
};

const formatDistance = (m: number): string =>
  m >= 1000 ? `${(m / 1000).toFixed(1)} kilómetros` : `${Math.round(m)} metros`;

const formatDuration = (s: number): string => {
  const min = Math.round(s / 60);
  if (min < 60) return `${min} minuto${min !== 1 ? "s" : ""}`;
  const h = Math.floor(min / 60), r = min % 60;
  return `${h} hora${h !== 1 ? "s" : ""}${r ? ` y ${r} minutos` : ""}`;
};

// Build a curved polyline between two points that arcs away from danger zones (north detour).
function buildSafeCurve(a: [number, number], b: [number, number]): [number, number][] {
  const steps = 24;
  const dx = b[1] - a[1];
  const dy = b[0] - a[0];
  // perpendicular vector (rotate 90deg)
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len;
  const py = dx / len;
  const offset = len * 0.35; // curve amplitude in degrees-ish
  const points: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // bezier-like bulge: sin(pi t) gives 0..1..0
    const bulge = Math.sin(Math.PI * t) * offset;
    const lat = a[0] + dy * t + py * bulge;
    const lng = a[1] + dx * t + px * bulge;
    points.push([lat, lng]);
  }
  return points;
}


function SafeRoute() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const routeLayer = useRef<any>(null);
  const originMarker = useRef<any>(null);
  const destMarker = useRef<any>(null);

  const [originText, setOriginText] = useState("Metro Hidalgo");
  const [destText, setDestText] = useState("Zona Rosa");
  const [originCoords, setOriginCoords] = useState<[number, number]>(LOCATIONS["Metro Hidalgo"]);
  const [destCoords, setDestCoords] = useState<[number, number]>(LOCATIONS["Zona Rosa"]);
  const [originSuggestions, setOriginSuggestions] = useState<NominatimResult[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<NominatimResult[]>([]);
  const [originFocused, setOriginFocused] = useState(false);
  const [destFocused, setDestFocused] = useState(false);
  const [originLoading, setOriginLoading] = useState(false);
  const [destLoading, setDestLoading] = useState(false);
  const originDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const destDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeRoute, setActiveRoute] = useState<"normal" | "safe" | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<string | null>(null);

  const [escortOpen, setEscortOpen] = useState(false);
  const [escortActive, setEscortActive] = useState(false);
  const [escortAlert, setEscortAlert] = useState(false);

  const [communityOpen, setCommunityOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>(INITIAL_COMMENTS);
  const [newComment, setNewComment] = useState("");
  const [otroText, setOtroText] = useState("");
  const [isPro, setIsPro] = useState(() =>
    typeof window !== "undefined" && localStorage.getItem("passo_is_pro") === "true"
  );
  const [bannerVisible, setBannerVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("passo_banner_dismissed") !== "true";
  });
  const [proModalOpen, setProModalOpen] = useState(false);

  const [heatmapOn, setHeatmapOn] = useState(true);
  const heatLayer = useRef<any>(null);
  const [heatPoints, setHeatPoints] = useState<[number, number, number][]>(HEAT_POINTS);
  const [heatLoading, setHeatLoading] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const [transport, setTransport] = useState<TransportMode>("walk");
  const [nightMode, setNightMode] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [currentInstruction, setCurrentInstruction] = useState<string | null>(null);
  const speechTimeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [routeSteps, setRouteSteps] = useState<OsrmStep[]>([]);
  const [routeMeta, setRouteMeta] = useState<RouteMeta | null>(null);
  const [locating, setLocating] = useState(false);
  const [userLatLng, setUserLatLng] = useState<[number, number] | null>(null);
  const userMarker = useRef<any>(null);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeCategories, setActiveCategories] = useState<Set<AlertCategory>>(
    new Set(["seguridad", "infraestructura", "personas", "comunidad"] as AlertCategory[])
  );
  const alertLayerGroups = useRef<Map<AlertCategory, any>>(new Map());


  const originPos: [number, number] = userLatLng ?? originCoords;
  const destPos = destCoords;

  // Init map
  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !mapRef.current) return;

      const map = L.map(mapRef.current, {
        center: [19.4326, -99.1332],
        zoom: 12,
        zoomControl: false,
      });
      mapInstance.current = map;
      setMapReady(true);

      L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        { attribution: "© OpenStreetMap © CARTO", maxZoom: 19 }
      ).addTo(map);

      const pinIcon = (color: string, emoji: string) =>
        L.divIcon({
          className: "",
          html: `<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:3px solid white;box-shadow:0 4px 10px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;"><span style="transform:rotate(45deg);font-size:14px;">${emoji}</span></div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 30],
        });

      originMarker.current = L.marker(originPos, { icon: pinIcon("#a855f7", "📍") })
        .addTo(map).bindPopup("Origen");
      destMarker.current = L.marker(destPos, { icon: pinIcon("#22c55e", "🏁") })
        .addTo(map).bindPopup("Destino");

      const dangerIcon = L.divIcon({
        className: "",
        html: `<div style="width:28px;height:28px;border-radius:50%;background:#ef4444;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 0 14px #ef4444aa;">⚠</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      DANGER_ZONES.forEach((d) => {
        L.marker(d.pos, { icon: dangerIcon }).addTo(map).bindPopup(d.label);
      });

      map.on("popupopen", (e: any) => {
        const el: HTMLElement | null = e.popup.getElement();
        if (!el) return;
        el.querySelectorAll<HTMLButtonElement>("[data-action='share']").forEach((btn) => {
          btn.onclick = () => {
            const coords = `${btn.dataset.lat}, ${btn.dataset.lng}`;
            navigator.clipboard.writeText(coords).catch(() => {});
            const orig = btn.textContent;
            btn.textContent = "✅ ¡Copiado!";
            setTimeout(() => { if (btn) btn.textContent = orig; }, 2000);
          };
        });
        el.querySelectorAll<HTMLButtonElement>("[data-action='info']").forEach((btn) => {
          btn.onclick = () => {
            btn.textContent = "📞 Reporta al 800 639 4730";
            btn.style.background = "#7c3aed";
          };
        });
      });
    })();
    return () => {
      cancelled = true;
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch real crime data via backend proxy (avoids CORS)
  useEffect(() => {
    setHeatLoading(true);
    fetch("/api/heatmap-data")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        const points: [number, number, number][] = (data.points ?? []).map(
          (p: { lat: number; lng: number; intensity: number }) =>
            [p.lat, p.lng, p.intensity] as [number, number, number]
        );
        if (points.length > 0) setHeatPoints(points);
      })
      .catch(() => { /* keeps HEAT_POINTS fallback already in state */ })
      .finally(() => setHeatLoading(false));
  }, []);

  // Move markers when origin/destination change
  useEffect(() => {
    if (originMarker.current) originMarker.current.setLatLng(originPos);
    if (destMarker.current) destMarker.current.setLatLng(destPos);
  }, [originPos, destPos]);

  // Draw / update route — OSRM real streets with simulated-curve fallback
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    (async () => {
      const L = (await import("leaflet")).default;
      if (routeLayer.current) {
        map.removeLayer(routeLayer.current);
        routeLayer.current = null;
      }
      if (!activeRoute) return;

      const baseColor = activeRoute === "normal" ? "#3b82f6" : "#22c55e";
      let weight = 6;
      let dashArray: string | undefined;
      let color = baseColor;
      if (transport === "walk") weight = 3;
      else if (transport === "car") weight = 8;
      else if (transport === "metro") { weight = 5; dashArray = "2 10"; }
      else if (transport === "bike") { weight = 5; color = "#10b981"; }
      else if (transport === "bus") weight = 6;

      const profile = (transport === "car" || transport === "bus") ? "driving" : "foot";
      const midLat = (originPos[0] + destPos[0]) / 2 - 0.008;
      const midLng = (originPos[1] + destPos[1]) / 2 - 0.005;
      const waypoints = activeRoute === "safe"
        ? `${originPos[1]},${originPos[0]};${midLng},${midLat};${destPos[1]},${destPos[0]}`
        : `${originPos[1]},${originPos[0]};${destPos[1]},${destPos[0]}`;
      const osrmUrl =
        `https://router.project-osrm.org/route/v1/${profile}/${waypoints}` +
        `?overview=full&geometries=geojson&steps=true`;

      let coords: [number, number][];
      try {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 8000);
        const res = await fetch(osrmUrl, { signal: controller.signal });
        clearTimeout(tid);
        const data = await res.json();
        if (data.code === "Ok" && data.routes?.[0]?.geometry?.coordinates?.length) {
          coords = (data.routes[0].geometry.coordinates as [number, number][]).map(
            ([lng, lat]) => [lat, lng] as [number, number]
          );
          const leg = data.routes[0].legs?.[0];
          setRouteSteps((leg?.steps as OsrmStep[]) ?? []);
          setRouteMeta({ distance: data.routes[0].distance, duration: data.routes[0].duration });
        } else {
          throw new Error("OSRM: no route");
        }
      } catch {
        coords = activeRoute === "normal"
          ? [originPos, destPos]
          : buildSafeCurve(originPos, destPos);
        setRouteSteps([]);
        setRouteMeta(null);
      }

      const group = L.layerGroup();
      L.polyline(coords, {
        color,
        weight,
        opacity: 0.9,
        dashArray,
        lineCap: "round",
        lineJoin: "round",
        smoothFactor: 1,
      }).addTo(group);

      if (transport === "metro" || transport === "bike") {
        const emoji = transport === "metro" ? "Ⓜ️" : "🚲";
        const bg = transport === "metro" ? "#f97316" : "#10b981";
        const step = Math.max(2, Math.floor(coords.length / 6));
        const decoIcon = L.divIcon({
          className: "",
          html: `<div style="width:20px;height:20px;border-radius:50%;background:${bg};border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:11px;box-shadow:0 2px 6px rgba(0,0,0,0.5)">${emoji}</div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });
        for (let i = step; i < coords.length - 1; i += step) {
          L.marker(coords[i], { icon: decoIcon, interactive: false }).addTo(group);
        }
      }

      routeLayer.current = group.addTo(map);
      map.fitBounds(L.latLngBounds(coords), { padding: [80, 80] });
    })();
  }, [activeRoute, originPos, destPos, transport]);


  // Heatmap layer (Leaflet.heat)
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    (async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet.heat");
      if (heatLayer.current) {
        map.removeLayer(heatLayer.current);
        heatLayer.current = null;
      }
      if (!heatmapOn) return;
      const sorted = [...heatPoints].sort((a, b) => b[2] - a[2]);
      console.log("Puntos heatmap:", heatPoints.length);
      console.log("Max intensity point:", sorted[0]);
      console.log("Min intensity point:", sorted[sorted.length - 1]);

      const layer = (L as any).heatLayer(heatPoints, {
        radius: 80,
        blur: 60,
        scaleRadius: true,
        maxZoom: 13,
        minOpacity: 0.5,
        gradient: { 0.1: "#00ff00", 0.3: "#ffff00", 0.5: "#ff8800", 0.7: "#ff4400", 1.0: "#ff0000" },
      });
      layer.addTo(map);
      const canvas = (layer as any)._canvas as HTMLCanvasElement | undefined;
      if (canvas) canvas.style.opacity = "0.6";
      heatLayer.current = layer;
      if (routeLayer.current && routeLayer.current.bringToFront) routeLayer.current.bringToFront();
    })();
  }, [heatmapOn, heatPoints, mapReady]);

  // Alert markers — rebuild when active categories or map readiness change
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    (async () => {
      const L = (await import("leaflet")).default;
      alertLayerGroups.current.forEach((g) => map.removeLayer(g));
      alertLayerGroups.current.clear();

      const makePopup = (pt: AlertPoint) =>
        `<div style="font-family:system-ui,sans-serif;min-width:190px;max-width:230px;padding:2px 0;">
          <div style="font-weight:700;font-size:13px;margin-bottom:3px;">${pt.emoji} ${pt.title}</div>
          <div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">${pt.desc}</div>
          <div style="font-size:10px;color:#64748b;margin-bottom:10px;">🕐 ${pt.time}</div>
          <button data-action="share" data-lat="${pt.pos[0]}" data-lng="${pt.pos[1]}"
            style="display:block;width:100%;padding:6px 0;background:#3b82f6;color:white;border:none;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;margin-bottom:${pt.special ? "5px" : "0"};">
            📋 Compartir ubicación
          </button>
          ${pt.special === "desaparecida" ? `<button data-action="info"
            style="display:block;width:100%;padding:6px 0;background:#a855f7;color:white;border:none;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;">
            👤 Ver más info
          </button>` : ""}
        </div>`;

      const grouped = new Map<AlertCategory, AlertPoint[]>();
      ALERT_POINTS.forEach((pt) => {
        if (!grouped.has(pt.category)) grouped.set(pt.category, []);
        grouped.get(pt.category)!.push(pt);
      });

      for (const [cat, pts] of grouped) {
        if (!activeCategories.has(cat)) continue;
        const group = L.layerGroup();
        pts.forEach((pt) => {
          const sz = pt.pulse ? 34 : 28;
          const icon = L.divIcon({
            className: "",
            html: `<div class="${pt.pulse ? "alert-pulse" : ""}" style="width:${sz}px;height:${sz}px;border-radius:50%;background:${pt.color};border:2.5px solid white;display:flex;align-items:center;justify-content:center;font-size:${pt.pulse ? 16 : 13}px;box-shadow:0 3px 10px ${pt.color}88;">${pt.emoji}</div>`,
            iconSize: [sz, sz],
            iconAnchor: [sz / 2, sz / 2],
          });
          L.marker(pt.pos, { icon }).addTo(group).bindPopup(makePopup(pt), {
            className: "passo-popup",
            maxWidth: 240,
          });
        });
        group.addTo(map);
        alertLayerGroups.current.set(cat, group);
      }
    })();
  }, [activeCategories, mapReady]);


  const clearUserLocation = () => {
    setUserLatLng(null);
    if (userMarker.current && mapInstance.current) {
      mapInstance.current.removeLayer(userMarker.current);
      userMarker.current = null;
    }
  };

  const requestLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Tu navegador no soporta geolocalización.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLocating(false);
        setUserLatLng([lat, lng]);

        const map = mapInstance.current;
        if (!map) return;
        map.setView([lat, lng], 15);
        if (userMarker.current) map.removeLayer(userMarker.current);

        const L = (await import("leaflet")).default;
        const icon = L.divIcon({
          className: "",
          html: `<div class="user-location-dot" style="width:22px;height:22px;border-radius:50%;background:#3b82f6;border:3px solid white;display:flex;align-items:center;justify-content:center;"><span style="font-size:8px;font-weight:700;color:white;letter-spacing:-0.5px;">Tú</span></div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });
        userMarker.current = L.marker([lat, lng], { icon }).addTo(map).bindPopup("📍 Mi ubicación actual");
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          toast.error("No se pudo obtener tu ubicación. Selecciona un origen.");
        } else {
          toast.error("Señal GPS débil. Intenta de nuevo.");
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const callNow = () => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = null;
    setEmergencyOpen(false);
    setCountdown(null);
    if (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
      window.location.href = "tel:911";
    } else {
      toast.error("Marca 911 desde tu teléfono", {
        duration: 8000,
        style: { background: "#991b1b", color: "white", border: "1px solid #dc2626" },
      });
    }
  };

  const cancelEmergency = () => {
    setEmergencyOpen(false);
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = null;
    setCountdown(null);
  };

  useEffect(() => {
    if (!emergencyOpen) return;
    setCountdown(5);
    let remaining = 5;
    countdownRef.current = setInterval(() => {
      remaining -= 1;
      setCountdown(remaining);
      if (remaining <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        countdownRef.current = null;
        setEmergencyOpen(false);
        setCountdown(null);
        if (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
          window.location.href = "tel:911";
        } else {
          toast.error("Marca 911 desde tu teléfono", {
            duration: 8000,
            style: { background: "#991b1b", color: "white", border: "1px solid #dc2626" },
          });
        }
      }
    }, 1000);
    return () => { if (countdownRef.current) clearInterval(countdownRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emergencyOpen]);

  const stopVoice = () => {
    speechSynthesis.cancel();
    speechTimeouts.current.forEach(clearTimeout);
    speechTimeouts.current = [];
    setVoiceActive(false);
    setCurrentInstruction(null);
  };

  const toggleVoice = () => {
    if (voiceActive) { stopVoice(); return; }
    setVoiceActive(true);
    speechSynthesis.cancel();

    const speak = (text: string) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "es-MX"; u.rate = 0.95; u.pitch = 1.0;
      speechSynthesis.speak(u);
    };

    const schedule = (delayMs: number, text: string) => {
      const t = setTimeout(() => {
        setCurrentInstruction(text);
        speak(text);
        const t2 = setTimeout(() => setCurrentInstruction(null), 4000);
        speechTimeouts.current.push(t2);
      }, delayMs);
      speechTimeouts.current.push(t);
    };

    // Build instruction list
    const instructions: { delay: number; text: string }[] = [];

    const intro = [
      `Iniciando ruta segura hacia ${destText}.`,
      routeMeta ? `Distancia total: ${formatDistance(routeMeta.distance)}.` : "",
      routeMeta ? `Tiempo estimado: ${formatDuration(routeMeta.duration)}.` : "",
    ].filter(Boolean).join(" ");
    instructions.push({ delay: 0, text: intro });

    if (routeSteps.length > 0) {
      const secsPerMeter = 1 / SPEED_MS[transport];
      let cumulativeMs = 2500;
      routeSteps.forEach((step) => {
        instructions.push({ delay: cumulativeMs, text: buildInstruction(step) });
        cumulativeMs += step.distance * secsPerMeter * 1000;
      });
    } else {
      // Fallback when OSRM returned no steps
      const distFmt = routeMeta ? formatDistance(routeMeta.distance) : "tu destino";
      instructions.push({ delay: 2500, text: `Sal de ${originText} y sigue la ruta señalada en el mapa.` });
      instructions.push({ delay: 9000, text: `Continúa hacia ${destText}. Mantente en zonas iluminadas.` });
      instructions.push({ delay: 18000, text: `En ${distFmt} llegarás a ${destText}.` });
      instructions.push({ delay: 27000, text: "Has llegado a tu destino. Viaje seguro." });
    }

    let lastDelay = 0;
    instructions.forEach(({ delay, text }) => {
      schedule(delay, text);
      lastDelay = Math.max(lastDelay, delay);
    });

    const tEnd = setTimeout(() => {
      setVoiceActive(false);
      setCurrentInstruction(null);
      speechTimeouts.current = [];
    }, lastDelay + 6000);
    speechTimeouts.current.push(tEnd);
  };

  const activatePro = () => {
    localStorage.setItem("passo_is_pro", "true");
    localStorage.setItem("passo_banner_dismissed", "true");
    setIsPro(true);
    setBannerVisible(false);
    setProModalOpen(false);
    toast.success("🎉 ¡Bienvenido a Passo Maps Pro! Tu mes gratis inicia hoy.");
  };

  const dismissBanner = () => {
    localStorage.setItem("passo_banner_dismissed", "true");
    setBannerVisible(false);
  };

  const calculateRoute = () => {
    if (originPos[0] === destPos[0] && originPos[1] === destPos[1]) {
      toast.error("Origen y destino deben ser distintos");
      return;
    }
    if (!activeRoute) setActiveRoute("safe");
    const map = mapInstance.current;
    if (map) {
      map.fitBounds([originPos, destPos], { padding: [80, 80] });
    }
    toast.success("Ruta calculada", {
      style: { background: "oklch(0.32 0.12 155)", color: "white", border: "1px solid oklch(0.72 0.2 155)" },
    });
  };

  const submitReport = () => {
    if (!selectedIncident) return;
    if (selectedIncident === "Otro:" && !otroText.trim()) return;
    setReportOpen(false);
    setSelectedIncident(null);
    setOtroText("");
    toast.success("Reporte recibido. Actualizando rutas...", {
      style: { background: "oklch(0.32 0.12 155)", color: "white", border: "1px solid oklch(0.72 0.2 155)" },
    });
  };

  const toggleEscort = () => {
    if (!escortActive) {
      setEscortActive(true);
      setTimeout(() => setEscortAlert(true), 5000);
    } else {
      setEscortActive(false);
      setEscortAlert(false);
    }
  };

  const sendComment = () => {
    const text = newComment.trim();
    if (!text) return;
    const c: Comment = {
      id: Date.now().toString(),
      user: `Usuario_${Math.floor(1000 + Math.random() * 9000)}`,
      message: text,
      type: "obstaculo",
      minutesAgo: 0,
    };
    setComments((prev) => [c, ...prev]);
    setNewComment("");
  };

  const timeAgo = (m: number) => (m === 0 ? "ahora" : `hace ${m} min`);

  const fetchNominatim = async (query: string): Promise<NominatimResult[]> => {
    const params = new URLSearchParams({
      q: query, format: "json", limit: "5", countrycodes: "mx",
      viewbox: "-99.4,19.65,-98.8,19.0", bounded: "1",
    });
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?${params}`,
      { headers: { "Accept-Language": "es" } }
    );
    return res.json();
  };

  const handleOriginChange = (text: string) => {
    setOriginText(text);
    if (originDebounceRef.current) clearTimeout(originDebounceRef.current);
    if (text.length < 3) { setOriginSuggestions([]); return; }
    originDebounceRef.current = setTimeout(async () => {
      setOriginLoading(true);
      try { setOriginSuggestions(await fetchNominatim(text)); }
      catch { setOriginSuggestions([]); }
      finally { setOriginLoading(false); }
    }, 400);
  };

  const handleDestChange = (text: string) => {
    setDestText(text);
    if (destDebounceRef.current) clearTimeout(destDebounceRef.current);
    if (text.length < 3) { setDestSuggestions([]); return; }
    destDebounceRef.current = setTimeout(async () => {
      setDestLoading(true);
      try { setDestSuggestions(await fetchNominatim(text)); }
      catch { setDestSuggestions([]); }
      finally { setDestLoading(false); }
    }, 400);
  };

  const selectOriginResult = (r: NominatimResult) => {
    const lat = parseFloat(r.lat), lng = parseFloat(r.lon);
    const name = r.display_name.split(",")[0];
    setOriginText(name); setOriginCoords([lat, lng]); setOriginSuggestions([]);
    if (originMarker.current) originMarker.current.setLatLng([lat, lng]);
    if (mapInstance.current) mapInstance.current.panTo([lat, lng]);
  };

  const selectDestResult = (r: NominatimResult) => {
    const lat = parseFloat(r.lat), lng = parseFloat(r.lon);
    const name = r.display_name.split(",")[0];
    setDestText(name); setDestCoords([lat, lng]); setDestSuggestions([]);
    if (destMarker.current) destMarker.current.setLatLng([lat, lng]);
    if (mapInstance.current) mapInstance.current.panTo([lat, lng]);
  };

  const quickSelectOrigin = (name: string) => {
    const pos = LOCATIONS[name];
    setOriginText(name); setOriginCoords(pos); setOriginSuggestions([]);
    if (originMarker.current) originMarker.current.setLatLng(pos);
  };

  const quickSelectDest = (name: string) => {
    const pos = LOCATIONS[name];
    setDestText(name); setDestCoords(pos); setDestSuggestions([]);
    if (destMarker.current) destMarker.current.setLatLng(pos);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-background text-foreground">
      <style>{`
        @keyframes alertPulse {
          0%   { box-shadow: 0 0 0 0   rgba(168,85,247,0.7); }
          70%  { box-shadow: 0 0 0 14px rgba(168,85,247,0);  }
          100% { box-shadow: 0 0 0 0   rgba(168,85,247,0);   }
        }
        .alert-pulse { animation: alertPulse 1.5s ease-out infinite; }
        .passo-popup .leaflet-popup-content-wrapper {
          background: #1e1e2e; color: #e2e8f0; border: 1px solid #334155;
          border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,0.5);
        }
        .passo-popup .leaflet-popup-tip { background: #1e1e2e; }
        @keyframes userPulse {
          0%   { box-shadow: 0 0 0 0   rgba(59,130,246,0.65); }
          70%  { box-shadow: 0 0 0 14px rgba(59,130,246,0);   }
          100% { box-shadow: 0 0 0 0   rgba(59,130,246,0);    }
        }
        .user-location-dot { animation: userPulse 1.5s ease-out infinite; }
      `}</style>
      <div ref={mapRef} className="absolute inset-0 z-0" />

      {/* Logo flotante */}
      <img
        src={logoSrc}
        alt="Passo Maps"
        width={52}
        height={52}
        className="absolute right-3 top-3 z-[5] pointer-events-none"
        style={{ filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.45))" }}
      />

      {/* Emergency 911 button */}
      <button
        onClick={() => setEmergencyOpen(true)}
        className="absolute right-3 top-[76px] z-20 flex flex-col items-center gap-0.5 rounded-2xl bg-danger px-3 py-2 text-white shadow-xl shadow-danger/50 transition hover:bg-danger/90 active:scale-95"
        aria-label="Llamar al 911"
      >
        <span className="text-base leading-none">📞</span>
        <span className="text-[11px] font-black leading-none tracking-wide">911</span>
      </button>

      {/* Voice instruction banner */}
      {currentInstruction && (
        <div className="absolute bottom-24 left-3 right-3 z-20 pointer-events-none">
          <div className="mx-auto max-w-md animate-pulse-once rounded-xl border border-primary/60 bg-card/95 px-4 py-3 shadow-lg backdrop-blur-md">
            <p className="text-sm font-semibold text-primary">🔊 {currentInstruction}</p>
          </div>
        </div>
      )}

      {/* Top panel */}
      <div className="absolute left-0 right-0 top-0 z-10 px-3 pt-3">
        <div className="mx-auto max-w-md">
          <div className="rounded-2xl border border-border bg-card/90 shadow-xl backdrop-blur-md flex flex-col max-h-[85vh] overflow-hidden">
            {panelCollapsed ? (
              /* Collapsed: slim bar */
              <div className="flex items-center gap-2 px-3 py-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground text-xs font-bold">P</div>
                <h1 className="text-sm font-bold leading-tight">Passo Maps{isPro && <span className="ml-1 text-yellow-400">⭐</span>}</h1>
                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    onClick={() => setHeatmapOn((v) => !v)}
                    className={`rounded-full px-2 py-1 text-[10px] font-semibold ring-1 transition ${
                      heatmapOn
                        ? "bg-danger/20 text-danger ring-danger/40"
                        : "bg-secondary text-muted-foreground ring-border"
                    }`}
                    aria-label="Mapa de Riesgo"
                  >
                    {heatLoading ? "⏳" : "🌡️"}
                  </button>
                  {activeRoute && (
                    <button
                      onClick={() => setEscortOpen(true)}
                      className="rounded-full bg-safe/20 px-2 py-1 text-[10px] font-semibold text-safe ring-1 ring-safe/40"
                      aria-label="Escolta"
                    >
                      🛡
                    </button>
                  )}
                  <button
                    onClick={() => setPanelCollapsed(false)}
                    className="rounded-full bg-secondary px-2 py-1 text-[10px] font-semibold text-foreground ring-1 ring-border"
                    aria-label="Expandir panel"
                  >
                    ▼
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="overflow-y-auto flex-1 p-3">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">P</div>
                      <div>
                        <h1 className="text-sm font-bold leading-tight">
                          Passo Maps{isPro && <span className="ml-1 text-yellow-400">⭐</span>}
                        </h1>
                        <span className="flex items-center gap-1">
                          <p className="text-[10px] text-muted-foreground">
                            {isPro ? "✨ Pro · CDMX" : "CDMX · Navegación segura"}
                          </p>
                          {isPro && (
                            <button
                              onClick={() => {
                                localStorage.removeItem("passo_is_pro");
                                localStorage.removeItem("passo_banner_dismissed");
                                setIsPro(false);
                                setBannerVisible(true);
                              }}
                              aria-label="Cancelar Pro"
                              className="text-[9px] leading-none text-muted-foreground/60 hover:text-muted-foreground transition"
                            >✕</button>
                          )}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setHeatmapOn((v) => !v)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 transition ${
                          heatmapOn
                            ? "bg-danger/20 text-danger ring-danger/40"
                            : "bg-secondary text-muted-foreground ring-border"
                        }`}
                      >
                        {heatLoading ? "⏳" : "🌡️"} Mapa de Riesgo
                      </button>
                      <button
                        onClick={() => setFiltersOpen((v) => !v)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 transition ${
                          filtersOpen
                            ? "bg-primary/20 text-primary ring-primary/40"
                            : "bg-secondary text-muted-foreground ring-border"
                        }`}
                      >
                        🔍 Filtros
                      </button>
                      {activeRoute && (
                        <button
                          onClick={() => setEscortOpen(true)}
                          className="rounded-full bg-safe/20 px-2.5 py-1 text-[11px] font-semibold text-safe ring-1 ring-safe/40"
                        >
                          🛡 Escolta
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Filter panel */}
                  {filtersOpen && (
                    <div className="mb-3 rounded-xl border border-border bg-secondary/40 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-foreground/70">Alertas en el mapa</p>
                        <div className="flex gap-1">
                          <button
                            onClick={() => setActiveCategories(new Set(Object.keys(CATEGORY_META) as AlertCategory[]))}
                            className="rounded-full px-2 py-0.5 text-[9px] font-semibold text-primary ring-1 ring-primary/40 hover:bg-primary/10 transition"
                          >Ver todos</button>
                          <button
                            onClick={() => setActiveCategories(new Set())}
                            className="rounded-full px-2 py-0.5 text-[9px] font-semibold text-muted-foreground ring-1 ring-border hover:bg-secondary transition"
                          >Ocultar todos</button>
                        </div>
                      </div>
                      <div className="space-y-1">
                        {(Object.entries(CATEGORY_META) as [AlertCategory, { label: string; dot: string }][]).map(([cat, meta]) => {
                          const count = ALERT_POINTS.filter((a) => a.category === cat).length;
                          const active = activeCategories.has(cat);
                          return (
                            <button
                              key={cat}
                              onClick={() =>
                                setActiveCategories((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(cat)) next.delete(cat); else next.add(cat);
                                  return next;
                                })
                              }
                              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-medium transition ${
                                active ? "bg-primary/10 text-foreground ring-1 ring-primary/30" : "bg-background/40 text-muted-foreground"
                              }`}
                            >
                              <span>{meta.dot}</span>
                              <span className="flex-1">{meta.label}</span>
                              <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                                {count}
                              </span>
                              <span className={`relative h-4 w-7 rounded-full transition-colors ${active ? "bg-primary" : "bg-muted"}`}>
                                <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${active ? "left-[14px]" : "left-0.5"}`} />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Origin/Destination selectors */}
                  <div className="space-y-2">
                    {/* Origin */}
                    <div>
                      <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/60 px-3 py-2">
                        <span className="text-base shrink-0">📍</span>
                        <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">Origen</span>
                        {locating ? (
                          <span className="ml-auto text-right text-sm text-muted-foreground italic">Ubicando...</span>
                        ) : userLatLng ? (
                          <>
                            <span className="ml-auto text-sm font-medium text-primary">Mi ubicación actual</span>
                            <button
                              onClick={clearUserLocation}
                              className="shrink-0 rounded-full p-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                              aria-label="Quitar ubicación real"
                            >✕</button>
                          </>
                        ) : (
                          <div className="ml-2 flex flex-1 items-center gap-1.5">
                            <button
                              onClick={requestLocation}
                              title="Usar mi ubicación actual"
                              className="shrink-0 flex flex-col items-center gap-0.5 rounded-xl bg-primary px-2 py-1.5 text-primary-foreground shadow-md shadow-primary/30 transition hover:bg-primary/90 active:scale-95"
                            >
                              <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
                                <path d="M12 2L2 22l10-5 10 5z" />
                              </svg>
                              <span className="text-[9px] font-semibold leading-none">GPS</span>
                            </button>
                            <input
                              type="text"
                              value={originText}
                              onChange={(e) => handleOriginChange(e.target.value)}
                              onFocus={() => setOriginFocused(true)}
                              onBlur={() => setTimeout(() => setOriginFocused(false), 150)}
                              placeholder="¿Desde dónde sales?"
                              className="flex-1 bg-transparent text-right text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground/50"
                            />
                          </div>
                        )}
                      </div>
                      {/* Origin suggestions */}
                      {originFocused && !userLatLng && (
                        <div className="mt-1 rounded-xl border border-border bg-card shadow-lg overflow-hidden">
                          {originText.length < 3 && (
                            <>
                              <p className="px-3 pt-2 pb-1 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Lugares populares</p>
                              {QUICK_SUGGESTIONS.map((name) => (
                                <button key={name} onMouseDown={() => quickSelectOrigin(name)}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-secondary transition">
                                  <span className="text-xs text-muted-foreground">📍</span> {name}
                                </button>
                              ))}
                            </>
                          )}
                          {originText.length >= 3 && originLoading && (
                            <p className="px-3 py-2 text-sm text-muted-foreground">Buscando...</p>
                          )}
                          {originText.length >= 3 && !originLoading && originSuggestions.length === 0 && (
                            <p className="px-3 py-2 text-sm text-muted-foreground">No encontramos ese lugar en CDMX</p>
                          )}
                          {originSuggestions.map((r) => (
                            <button key={r.place_id} onMouseDown={() => selectOriginResult(r)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-secondary transition">
                              <span className="shrink-0 text-xs text-muted-foreground">📍</span>
                              <span className="text-sm text-foreground truncate">{r.display_name.split(",").slice(0, 2).join(", ")}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {!userLatLng && (
                        <div className="mt-1 flex flex-wrap items-center gap-1 px-1">
                          <span className="text-[9px] text-muted-foreground">Sugerencias:</span>
                          {QUICK_SUGGESTIONS.map((name) => (
                            <button key={name} onClick={() => quickSelectOrigin(name)}
                              className="rounded-full bg-secondary px-2 py-0.5 text-[9px] text-foreground/80 transition hover:bg-primary/15 hover:text-primary">
                              {name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Destination */}
                    <div>
                      <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/60 px-3 py-2">
                        <span className="text-base shrink-0">🏁</span>
                        <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">Destino</span>
                        <input
                          type="text"
                          value={destText}
                          onChange={(e) => handleDestChange(e.target.value)}
                          onFocus={() => setDestFocused(true)}
                          onBlur={() => setTimeout(() => setDestFocused(false), 150)}
                          placeholder="¿A dónde vas?"
                          className="ml-2 flex-1 bg-transparent text-right text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground/50"
                        />
                      </div>
                      {/* Destination suggestions */}
                      {destFocused && (
                        <div className="mt-1 rounded-xl border border-border bg-card shadow-lg overflow-hidden">
                          {destText.length < 3 && (
                            <>
                              <p className="px-3 pt-2 pb-1 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">Lugares populares</p>
                              {QUICK_SUGGESTIONS.map((name) => (
                                <button key={name} onMouseDown={() => quickSelectDest(name)}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-secondary transition">
                                  <span className="text-xs text-muted-foreground">🏁</span> {name}
                                </button>
                              ))}
                            </>
                          )}
                          {destText.length >= 3 && destLoading && (
                            <p className="px-3 py-2 text-sm text-muted-foreground">Buscando...</p>
                          )}
                          {destText.length >= 3 && !destLoading && destSuggestions.length === 0 && (
                            <p className="px-3 py-2 text-sm text-muted-foreground">No encontramos ese lugar en CDMX</p>
                          )}
                          {destSuggestions.map((r) => (
                            <button key={r.place_id} onMouseDown={() => selectDestResult(r)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-secondary transition">
                              <span className="shrink-0 text-xs text-muted-foreground">🏁</span>
                              <span className="text-sm text-foreground truncate">{r.display_name.split(",").slice(0, 2).join(", ")}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-1 px-1">
                        <span className="text-[9px] text-muted-foreground">Sugerencias:</span>
                        {QUICK_SUGGESTIONS.map((name) => (
                          <button key={name} onClick={() => quickSelectDest(name)}
                            className="rounded-full bg-secondary px-2 py-0.5 text-[9px] text-foreground/80 transition hover:bg-primary/15 hover:text-primary">
                            {name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={calculateRoute}
                      className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/30 transition hover:bg-primary/90"
                    >
                      Calcular Ruta
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setActiveRoute("normal")}
                      className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        activeRoute === "normal"
                          ? "bg-blue-500 text-white shadow-md shadow-blue-500/40"
                          : "bg-secondary text-secondary-foreground hover:bg-accent"
                      }`}
                    >
                      Ruta Normal
                    </button>
                    <button
                      onClick={() => setActiveRoute("safe")}
                      className={`relative rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        activeRoute === "safe"
                          ? "bg-safe text-black shadow-md shadow-safe/40"
                          : "bg-secondary text-secondary-foreground hover:bg-accent"
                      }`}
                    >
                      Ruta Segura
                    </button>
                  </div>

                  {/* Transport mode selector */}
                  <div className="mt-3 flex items-center justify-between gap-1.5">
                    {TRANSPORT_MODES.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setTransport(m.id)}
                        className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition ${
                          transport === m.id
                            ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                            : "bg-secondary text-muted-foreground hover:bg-accent"
                        }`}
                      >
                        <span className="text-lg leading-none">{m.icon}</span>
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Info badge for active mode */}
                  {(() => {
                    const m = TRANSPORT_MODES.find((x) => x.id === transport)!;
                    const safeMult = activeRoute === "safe" ? 1.2 : 1;
                    const nightMult = nightMode ? 1.2 : 1;
                    const minutes = Math.round(m.minutes * safeMult * nightMult);
                    const km = (m.km * safeMult).toFixed(1);
                    return (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary ring-1 ring-primary/40">
                          ⏱ {minutes} min · {km} km
                        </span>
                        {m.note && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-medium text-foreground/80 ring-1 ring-border">
                            {m.note}
                          </span>
                        )}
                      {activeRoute === "safe" && (
                        <button
                          onClick={toggleVoice}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 transition ${
                            voiceActive
                              ? "bg-primary/30 text-primary ring-primary/50"
                              : "bg-secondary text-muted-foreground ring-border hover:bg-accent"
                          }`}
                        >
                          {voiceActive ? "🔇 Silenciar" : "🔊 Activar voz"}
                        </button>
                      )}
                      </div>
                    );
                  })()}

                  {/* Temporal risk analysis */}
                  {activeRoute && (
                    <div className="mt-3">
                      <button
                        onClick={() => setAnalysisOpen((v) => !v)}
                        className="flex w-full items-center justify-between rounded-xl bg-secondary/60 px-3 py-2 text-[11px] font-semibold text-foreground ring-1 ring-border transition hover:bg-secondary"
                      >
                        <span>🕐 Ver análisis temporal</span>
                        <span className="text-muted-foreground">{analysisOpen ? "▲" : "▼"}</span>
                      </button>
                      {analysisOpen && (() => {
                        const currentHour = new Date().getHours();
                        const activeSlotIdx = TIME_SLOTS.findIndex((s) => s.hours.includes(currentHour));
                        const isNight = currentHour >= 21 || currentHour < 6;
                        return (
                          <div className="mt-2 space-y-2 rounded-xl border border-border bg-secondary/40 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-foreground/70">
                              Riesgo por horario · Metro Hidalgo → Zona Rosa
                            </p>
                            <div className="space-y-0.5">
                              {TIME_SLOTS.map((slot, i) => {
                                const isActive = activeSlotIdx === i;
                                return (
                                  <div
                                    key={i}
                                    className={`rounded-lg p-1.5 transition ${isActive ? "bg-primary/10 ring-1 ring-primary/50" : ""}`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="w-[88px] shrink-0 text-[10px] leading-tight text-foreground/80">
                                        {slot.label}
                                      </span>
                                      <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-background/60">
                                        <div
                                          className="absolute inset-y-0 left-0 rounded-full"
                                          style={{ width: `${slot.risk}%`, background: slot.color, opacity: 0.85 }}
                                        />
                                      </div>
                                      <span
                                        className="w-7 shrink-0 text-right text-[10px] font-bold"
                                        style={{ color: slot.color }}
                                      >
                                        {slot.risk}%
                                      </span>
                                    </div>
                                    {isActive && (
                                      <p className="mt-0.5 pl-[96px] text-[9px] text-primary/80">
                                        {slot.desc} · ahora
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                            <div
                              className={`rounded-xl border p-2.5 text-[11px] leading-snug ${
                                isNight
                                  ? "border-danger/40 bg-danger/10 text-danger"
                                  : "border-safe/40 bg-safe/10 text-safe"
                              }`}
                            >
                              {isNight
                                ? "⚠️ Hora de alto riesgo. Te recomendamos tomar un taxi de sitio o ir acompañada."
                                : "✅ Buen momento para viajar. Mantén tus pertenencias seguras."}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Night mode + status row */}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      {activeRoute === "safe" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-safe/15 px-2 py-0.5 font-semibold text-safe ring-1 ring-safe/40">
                          ✓ Evita 3 zonas
                        </span>
                      )}
                      {activeRoute === "normal" && (
                        <span className="text-blue-400">Ruta directa</span>
                      )}
                    </div>
                    <button
                      onClick={() => setNightMode((v) => !v)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 transition ${
                        nightMode
                          ? "bg-primary/30 text-primary ring-primary/50"
                          : "bg-secondary text-muted-foreground ring-border"
                      }`}
                    >
                      🌙 Modo Nocturno
                    </button>
                  </div>
                  {nightMode && (
                    <p className="mt-1.5 text-[10px] text-primary/90">Tiempos ajustados por condiciones nocturnas</p>
                  )}
                </div>

                {/* Collapse arrow */}
                <button
                  onClick={() => setPanelCollapsed(true)}
                  className="flex w-full items-center justify-center gap-1 rounded-b-2xl border-t border-border bg-secondary/40 py-1 text-[11px] font-semibold text-muted-foreground transition hover:bg-secondary"
                  aria-label="Minimizar panel"
                >
                  ▲
                </button>
              </>
            )}
          </div>
        </div>
      </div>


      {/* Escort alert */}
      {escortAlert && (
        <div className="absolute left-0 right-0 top-[320px] z-20 px-4">
          <div className="mx-auto max-w-md animate-pulse rounded-xl border border-danger bg-danger/90 p-3 text-white shadow-xl">
            <p className="text-sm font-bold">⚠️ Alerta enviada a:</p>
            <p className="text-xs">María García (+52 55 1234 5678)</p>
          </div>
        </div>
      )}

      {/* Pro Modal */}
      {proModalOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-yellow-500/50 bg-gray-950 p-6 shadow-2xl">
            <div className="mb-5 text-center">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-yellow-500/50 bg-yellow-500/10 px-4 py-1.5 text-sm font-bold text-yellow-400">
                ✨ PASSO MAPS PRO
              </div>
              <p className="text-3xl font-black text-green-400">🎁 1 MES GRATIS</p>
              <p className="mt-1 text-xs text-gray-400">Después $30/mes · Cancela cuando quieras</p>
            </div>

            <ul className="mb-5 space-y-2">
              {[
                "Rutas ilimitadas",
                "Sin anuncios",
                "Descarga rutas sin internet",
                "Marca ⭐ distinguida en comunidad",
                "Alertas prioritarias en tu zona",
                "Soporte preferencial",
              ].map((b) => (
                <li key={b} className="flex items-center gap-2 text-sm text-gray-200">
                  <span className="text-green-400">✅</span> {b}
                </li>
              ))}
            </ul>

            <button
              disabled
              className="mb-2 w-full cursor-not-allowed rounded-xl bg-gradient-to-r from-yellow-500 to-yellow-400 py-3 text-sm font-bold text-gray-900 opacity-50"
            >
              Próximamente
            </button>
            <p className="mb-3 text-center text-[10px] text-gray-500">Sin cobros durante 30 días · Pago seguro</p>
            <button
              onClick={() => setProModalOpen(false)}
              className="w-full rounded-xl bg-gray-800/80 py-2 text-xs text-gray-400 transition hover:bg-gray-700"
            >
              Ahora no
            </button>
          </div>
        </div>
      )}

      {/* Bottom bar */}
      <div className="absolute bottom-0 left-0 right-0 z-10 px-3 pb-4 pt-2">
        <div className="mx-auto flex max-w-md items-center gap-2">
          <button
            onClick={() => setCommunityOpen(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-full border border-border bg-card/90 px-4 py-3 text-sm font-semibold text-foreground shadow-lg backdrop-blur-md"
          >
            💬 Comunidad
          </button>
          <button
            onClick={() => setReportOpen(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-danger px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-danger/40"
          >
            ⚠️ Reportar
          </button>
        </div>
      </div>

      {/* Legend + Pro banner — columna izquierda inferior */}
      <div className="absolute bottom-24 left-3 z-10 flex flex-col items-start gap-1.5">
        <div className="rounded-xl border border-border bg-card/70 p-2.5 text-[10px] backdrop-blur-md">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-foreground/90">Índice de Riesgo</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: "#ef4444" }}/> Alto</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: "#f97316" }}/> Medio</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: "#eab308" }}/> Precaución</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: "#22c55e" }}/> Seguro</div>
          </div>
          <div className="mt-2 border-t border-border pt-1.5 space-y-0.5">
            <div className="flex items-center gap-2"><span className="h-1 w-4 rounded-full bg-blue-500"/> Ruta Normal</div>
            <div className="flex items-center gap-2"><span className="h-1 w-4 rounded-full bg-safe"/> Ruta Segura</div>
          </div>
        </div>

        {bannerVisible && !isPro && (
          <div className="flex max-w-[260px] items-center gap-1.5 rounded-xl border border-yellow-500/40 bg-gray-950/95 px-2.5 py-1.5 shadow-md backdrop-blur-md">
            <p className="min-w-0 flex-1 truncate text-[10px] text-gray-200">
              ✨ Pro gratis 1 mes · $30/mes después
            </p>
            <button
              onClick={() => setProModalOpen(true)}
              className="shrink-0 rounded-full border border-yellow-500/60 bg-yellow-500/15 px-2 py-0.5 text-[10px] font-bold text-yellow-400 transition hover:bg-yellow-500/25"
            >
              Activar
            </button>
            <button
              onClick={dismissBanner}
              aria-label="Cerrar"
              className="shrink-0 text-[12px] leading-none text-gray-500 transition hover:text-gray-300"
            >✕</button>
          </div>
        )}
      </div>

      {/* Emergency 911 modal */}
      {emergencyOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-danger/30 bg-card p-6 shadow-2xl">
            <div className="mb-4 flex flex-col items-center gap-2 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-danger/15 text-4xl ring-4 ring-danger/30">
                🚨
              </div>
              <h2 className="text-xl font-bold">¿Llamar al 911?</h2>
              <p className="text-sm text-muted-foreground">Servicio de emergencias</p>
            </div>
            <div className="mt-6 flex flex-col gap-3">
              <button
                onClick={callNow}
                className="w-full rounded-xl bg-danger py-3.5 text-sm font-bold text-white shadow-lg shadow-danger/40 transition hover:bg-danger/90"
              >
                {countdown !== null && countdown > 0
                  ? `Llamando en ${countdown}...`
                  : "Sí, llamar"}
              </button>
              <button
                onClick={cancelEmergency}
                className="w-full rounded-xl bg-secondary py-3.5 text-sm font-semibold text-secondary-foreground transition hover:bg-accent"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-md rounded-t-3xl border-t border-border bg-card p-5 shadow-2xl sm:rounded-3xl sm:border">
            <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-muted sm:hidden" />
            <div className="mb-1 flex items-center justify-between">
              <h2 className="text-lg font-bold">Reportar Incidente</h2>
              <button onClick={() => { setReportOpen(false); setSelectedIncident(null); setOtroText(""); }} className="rounded-full p-1 text-muted-foreground hover:bg-secondary">✕</button>
            </div>
            <p className="mb-4 text-xs text-muted-foreground">Ayuda a otras personas reportando lo que viste.</p>
            <div className="grid grid-cols-2 gap-2">
              {INCIDENT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setSelectedIncident(opt)}
                  className={`rounded-xl border p-4 text-left text-sm font-medium transition ${
                    selectedIncident === opt
                      ? "border-primary bg-primary/20 text-foreground ring-2 ring-primary"
                      : "border-border bg-secondary text-secondary-foreground hover:border-primary/50"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {selectedIncident === "Otro:" && (
              <input
                autoFocus
                type="text"
                value={otroText}
                onChange={(e) => setOtroText(e.target.value)}
                placeholder="Describe brevemente el incidente..."
                className="mt-3 w-full rounded-xl border border-border bg-secondary/60 px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary"
              />
            )}
            <button
              onClick={submitReport}
              disabled={!selectedIncident || (selectedIncident === "Otro:" && !otroText.trim())}
              className="mt-5 w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Enviar Reporte
            </button>
          </div>
        </div>
      )}

      {/* Escort Modal */}
      {escortOpen && (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-md rounded-t-3xl border-t border-border bg-card p-5 shadow-2xl sm:rounded-3xl sm:border">
            <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-muted sm:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">🛡 Modo Escolta</h2>
              <button onClick={() => setEscortOpen(false)} className="rounded-full p-1 text-muted-foreground hover:bg-secondary">✕</button>
            </div>
            <div className="rounded-2xl border border-border bg-secondary/60 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">Activar Modo Escolta</p>
                  <p className="text-[11px] text-muted-foreground">Comparte tu trayecto con un contacto</p>
                </div>
                <button
                  onClick={toggleEscort}
                  className={`relative h-7 w-12 rounded-full transition ${escortActive ? "bg-safe" : "bg-muted"}`}
                >
                  <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${escortActive ? "left-5" : "left-0.5"}`} />
                </button>
              </div>
            </div>
            {escortActive && (
              <div className="mt-4 rounded-2xl border border-safe/40 bg-safe/10 p-4 text-sm text-safe">
                <p className="font-semibold">✓ Monitoreando tu trayecto</p>
                <p className="mt-1 text-xs text-foreground/80">Tu contacto será alertado si te desvías de la ruta.</p>
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-background/40 px-3 py-2 text-xs text-foreground">
                  <div className="h-7 w-7 rounded-full bg-primary/40 text-center leading-7 text-foreground">M</div>
                  <div>
                    <p className="font-semibold">María García</p>
                    <p className="text-[10px] text-muted-foreground">+52 55 1234 5678</p>
                  </div>
                </div>
              </div>
            )}
            {escortAlert && (
              <div className="mt-3 rounded-xl border border-danger bg-danger/20 p-3 text-xs text-danger">
                ⚠️ Alerta enviada · Desvío detectado
              </div>
            )}
          </div>
        </div>
      )}

      {/* Community bottom sheet */}
      {communityOpen && (
        <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/60 backdrop-blur-sm" onClick={() => setCommunityOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[80vh] w-full max-w-md flex-col rounded-t-3xl border-t border-border bg-card shadow-2xl"
          >
            <div className="px-5 pt-3">
              <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-muted" />
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">💬 Comunidad</h2>
                  <p className="text-[11px] text-muted-foreground">Reportes recientes en tiempo real</p>
                </div>
                <button onClick={() => setCommunityOpen(false)} className="rounded-full p-1 text-muted-foreground hover:bg-secondary">✕</button>
              </div>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto px-5 pb-3">
              {comments.map((c) => (
                <div key={c.id} className="rounded-2xl border border-border bg-secondary/50 p-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/30 font-bold text-foreground">
                      {c.user.charAt(8).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-foreground">
                          <span className="mr-1">{TYPE_ICON[c.type]}</span>{c.user}
                        </p>
                        <span className="text-[10px] text-muted-foreground">{timeAgo(c.minutesAgo)}</span>
                      </div>
                      <p className="mt-1 text-xs text-foreground/90">{c.message}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border bg-card/80 p-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") sendComment(); }}
                  placeholder="Escribe un reporte o comentario..."
                  className="flex-1 rounded-full border border-border bg-secondary/60 px-4 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary"
                />
                <button
                  onClick={sendComment}
                  disabled={!newComment.trim()}
                  className="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/30 transition hover:bg-primary/90 disabled:opacity-40"
                >
                  Enviar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

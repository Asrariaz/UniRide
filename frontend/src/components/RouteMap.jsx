import { Component, useMemo, useState } from "react";
import L from "leaflet";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip } from "react-leaflet";
import { Activity, LocateFixed, Pause, Play, RotateCcw } from "lucide-react";
import { useSimulator } from "../context/SimulatorContext.jsx";

const busIcon = L.divIcon({
  className: "leaflet-bus-icon",
  html: '<span class="leaflet-bus-mark">▰</span>',
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

export function getPosition(coordinates, progress) {
  if (!coordinates?.length) return [24.7966, 67.1289];
  if (coordinates.length === 1) return coordinates[0];
  const segment = Math.min(progress * (coordinates.length - 1), coordinates.length - 1);
  const index = Math.floor(segment);
  const fraction = Math.min(1, segment - index);
  const start = coordinates[index];
  const end = coordinates[Math.min(index + 1, coordinates.length - 1)];
  return [
    start[0] + (end[0] - start[0]) * fraction,
    start[1] + (end[1] - start[1]) * fraction,
  ];
}

export function MapCanvas({ buses, activeBusId, routes, height = 330, onSelectBus }) {
  const [tileError, setTileError] = useState(false);
  const activeBus = buses.find((bus) => bus.id === activeBusId) || buses[0];
  const activeRoute = routes.find((route) => route.id === activeBus?.routeId) || routes[0];
  const center = activeRoute?.coordinates?.[Math.floor((activeRoute.coordinates.length - 1) / 2)] || [24.86, 67.11];
  const bounds = useMemo(
    () => routes.flatMap((route) => route.coordinates || []),
    [routes],
  );

  return (
    <div className="sim-map-frame" style={{ height }}>
      <MapErrorBoundary routeName={activeRoute?.name || "Karachi route"}>
        <MapContainer center={center} zoom={12} scrollWheelZoom className="sim-leaflet-map">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{
              tileerror: () => setTileError(true),
            }}
          />
          {routes.map((route) => (
            <Polyline
              key={route.id}
              positions={route.coordinates}
              pathOptions={{ color: route.color, weight: route.id === activeRoute?.id ? 5 : 3, opacity: route.id === activeRoute?.id ? 0.82 : 0.35 }}
            />
          ))}
          {routes.map((route) => route.coordinates.slice(0, -1).map((position, index) => (
            <CircleMarker
              key={`${route.id}-stop-${index}`}
              center={position}
              radius={5}
              pathOptions={{ color: "#fff", weight: 2, fillColor: route.color, fillOpacity: 0.95 }}
            >
              <Tooltip>{route.stops[index] || `${route.area} stop`}</Tooltip>
            </CircleMarker>
          )))}
          {buses.map((bus) => {
            const route = routes.find((entry) => entry.id === bus.routeId) || routes[0];
            const position = bus.location || getPosition(route.coordinates, 0);
            return (
              <Marker key={bus.id} position={position} icon={busIcon} eventHandlers={{ click: () => onSelectBus?.(bus.id) }}>
                <Tooltip direction="top" offset={[0, -16]} permanent={bus.id === activeBusId}>{bus.code}</Tooltip>
                <Popup>
                  <strong>{bus.code}</strong><br />
                  {route.name}<br />
                  {bus.gps.status} · Demo location
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </MapErrorBoundary>
      {tileError && <div className="sim-map-fallback" role="status">OpenStreetMap tiles could not load. The route and simulation state remain available; check your connection and retry.</div>}
      <div className="map-demo-ribbon"><span className="map-live-dot" /> FIXED DEMO LOCATION · NO GPS FEED</div>
      <div className="map-attribution-note">Map data © OpenStreetMap contributors</div>
    </div>
  );
}

export default function RouteMap({ busId, allBuses = false, height = 340, showControls = false }) {
  const { state, actions } = useSimulator();
  const bus = state.buses.find((entry) => entry.id === (busId || state.selectedBusId)) || state.buses[0];
  const route = state.routes.find((entry) => entry.id === bus.routeId) || state.routes[0];
  const position = bus.location || getPosition(route.coordinates, 0);
  const lastStopIndex = Math.max(0, route.stops.length - 1);
  const routeStopIndex = Math.min(Math.floor(bus.gps.progress * lastStopIndex), lastStopIndex);
  const currentStop = bus.locationLabel || route.stops[routeStopIndex] || route.area;
  const nextStop = route.stops[Math.min(Math.max(bus.gps.stopIndex, routeStopIndex + 1), lastStopIndex)];
  const eta = bus.etaMinutes ?? 18;

  return (
    <div className="route-map-widget">
      <MapCanvas
        buses={allBuses ? state.buses : [bus]}
        activeBusId={bus.id}
        routes={allBuses ? state.routes : [route]}
        height={height}
        onSelectBus={actions.setSelectedBus}
      />
      <div className="route-map-summary">
        <div className="route-map-primary">
          <div className="route-map-icon"><LocateFixed size={17} /></div>
          <div><span className="sim-overline">SAMPLE BUS LOCATION</span><strong>{currentStop}, Karachi</strong></div>
        </div>
        <div className="route-map-stat"><span>Movement</span><strong>Static</strong></div>
        <div className="route-map-stat"><span>Next stop</span><strong>{nextStop || route.stops[route.stops.length - 1]}</strong></div>
        <div className="route-map-stat"><span>Sample ETA</span><strong>{eta} min</strong></div>
        <span className={`sim-status sim-status-${statusTone(bus.gps.status)}`}><i />{bus.gps.status}</span>
      </div>
      {showControls && (
        <div className="gps-controls">
          {!bus.gps.running && bus.gps.progress === 0 && bus.gps.status === "Stopped" && (
            <button type="button" className="sim-button sim-button-primary" onClick={() => actions.startJourney(bus.id)}><Play size={15} />Start demo journey</button>
          )}
          {bus.gps.running && (
            <button type="button" className="sim-button sim-button-secondary" onClick={() => actions.pauseJourney(bus.id)}><Pause size={15} />Pause</button>
          )}
          {!bus.gps.running && (bus.gps.progress > 0 || bus.gps.status === "Paused") && bus.gps.progress < 1 && (
            <button type="button" className="sim-button sim-button-primary" onClick={() => actions.resumeJourney(bus.id)}><Play size={15} />Resume</button>
          )}
          {bus.gps.progress >= 1 && <span className="sim-status sim-status-green"><i />Journey completed</span>}
          <button type="button" className="sim-button sim-button-quiet" onClick={() => actions.resetJourney(bus.id)}><RotateCcw size={14} />Reset</button>
          <div className="gps-progress-wrap"><div className="gps-progress-label"><span>DEMO JOURNEY PROGRESS</span><strong>{Math.round(bus.gps.progress * 100)}%</strong></div><div className="gps-progress"><span style={{ width: `${bus.gps.progress * 100}%` }} /></div></div>
          <div className="gps-sim-note"><Activity size={14} />Predefined demo position · no live GPS service required. Coordinates: {position[0].toFixed(4)}, {position[1].toFixed(4)}</div>
        </div>
      )}
    </div>
  );
}

class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(`Could not render the ${this.props.routeName} map.`, error);
  }

  render() {
    if (this.state.failed) {
      return <div className="sim-map-fallback sim-map-fallback-error" role="alert">The map could not be displayed. Journey status and simulation controls are still available below.</div>;
    }
    return this.props.children;
  }
}

function statusTone(status) {
  if (status === "Journey Completed") return "green";
  if (status === "Approaching Stop" || status === "Stopped" || status === "Paused") return "orange";
  return "blue";
}

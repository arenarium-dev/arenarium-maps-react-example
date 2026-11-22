import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import reactLogo from "./assets/react.svg";
import "./App.css";

import {
    MapLibrary,
    type MapManager,
    type MapMarkerOptions,
} from "@arenarium/maps";
import {
    MaplibreProvider,
    MaplibreLightStyle,
} from "@arenarium/maps-integration-maplibre";
import "@arenarium/maps-integration-maplibre/main.css";

const PIN = { radius: 8, stroke: 2 };
const TOOLTIP = { width: 96, height: 64, radius: 12 };
const POPUP = { width: 156, height: 128, radius: 16 };

type MapBounds = ReturnType<MaplibreProvider["getBounds"]>;

type MarkerPoint = { id: string; rank: number; lat: number; lng: number };

/** Detached DOM nodes that the map manager places on the map and React renders into with portals. */
type MarkerElements = {
    pin: HTMLDivElement;
    tooltip: HTMLDivElement;
    popup: HTMLDivElement;
};

type Marker = MarkerPoint & { elements: MarkerElements };

type MapState = { provider: MaplibreProvider; manager: MapManager };

function Pin() {
    return (
        <div
            style={{
                width: PIN.radius * 2,
                height: PIN.radius * 2,
                borderRadius: PIN.radius,
                backgroundColor: "blue",
            }}
        />
    );
}

function Tooltip({ id }: { id: string }) {
    return (
        <div
            style={{
                width: TOOLTIP.width,
                height: TOOLTIP.height,
                borderRadius: TOOLTIP.radius,
                backgroundColor: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                fontWeight: "bold",
            }}
        >
            {id}
        </div>
    );
}

function Popup({ id }: { id: string }) {
    return (
        <div
            style={{
                width: POPUP.width,
                height: POPUP.height,
                borderRadius: POPUP.radius,
                backgroundColor: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                fontSize: 24,
                fontWeight: "bold",
            }}
        >
            <a href="https://react.dev" target="_blank">
                <img src={reactLogo} className="logo react" alt="React logo" />
            </a>
            <div>{id}</div>
        </div>
    );
}

function MarkerPortals({ marker }: { marker: Marker }) {
    return (
        <>
            {createPortal(<Pin />, marker.elements.pin)}
            {createPortal(<Tooltip id={marker.id} />, marker.elements.tooltip)}
            {createPortal(<Popup id={marker.id} />, marker.elements.popup)}
        </>
    );
}

const CENTERS = [
    { lat: 51.505, lng: -0.09 },
    { lat: 45, lng: 22 },
    { lat: 52.52, lng: 13.409 },
    { lat: 48.8566, lng: 2.3522 },
];

/** Generates the same pseudo-random markers on each call and keeps the ones inside the bounds. */
function generateMarkers(bounds: MapBounds): MarkerPoint[] {
    const radius = 10;
    const count = 64;
    const limit = 64;

    let seed = 1;
    const random = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };

    const points: MarkerPoint[] = [];
    for (let i = 0; i < count && points.length < limit; i++) {
        const index = Math.floor(random() * count);
        const distance = radius / (count - index);
        const center = CENTERS[index % CENTERS.length];

        const lat = center.lat + distance * (-1 + random() * 2);
        const lng = center.lng + distance * (-1 + random() * 2);
        if (lat < bounds.sw.lat || bounds.ne.lat < lat) continue;
        if (lng < bounds.sw.lng || bounds.ne.lng < lng) continue;

        points.push({ id: i.toString(), rank: i + 1, lat, lng });
    }
    return points;
}

function createMarkerElements(): MarkerElements {
    return {
        pin: document.createElement("div"),
        tooltip: document.createElement("div"),
        popup: document.createElement("div"),
    };
}

function toMarkerOptions(marker: Marker): MapMarkerOptions {
    return {
        id: marker.id,
        rank: marker.rank,
        lat: marker.lat,
        lng: marker.lng,
        pin: {
            element: marker.elements.pin,
            dimensions: PIN,
        },
        tooltip: {
            element: marker.elements.tooltip,
            dimensions: {
                size: { width: TOOLTIP.width, height: TOOLTIP.height },
                padding: 8,
                margin: 8,
            },
            style: { radius: TOOLTIP.radius },
        },
        popup: {
            element: marker.elements.popup,
            dimensions: {
                size: { width: POPUP.width, height: POPUP.height },
                padding: 8,
            },
            style: { radius: POPUP.radius },
        },
    };
}

function App() {
    const containerRef = useRef<HTMLDivElement>(null);
    const [map, setMap] = useState<MapState | null>(null);
    const [markers, setMarkers] = useState<Marker[]>([]);

    // Create the map and the manager, and dispose them on unmount.
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let disposed = false;
        let provider: MaplibreProvider | null = null;
        let manager: MapManager | null = null;
        const dispose = () => {
            manager?.dispose();
            provider?.dispose();
            manager = provider = null;
        };

        (async () => {
            const library = await MapLibrary.load(import.meta.env.VITE_API_KEY);
            if (disposed) return;

            provider = await MaplibreProvider.create({
                container,
                style: MaplibreLightStyle,
                center: { lat: 51.505, lng: -0.09 },
                zoom: 8,
            });
            if (disposed) return dispose();

            const handle = await library.provider.adapt(provider);
            if (disposed) return dispose();

            manager = await library.manager.create(handle);
            if (disposed) return dispose();

            manager.on("marker_click", ({ id }) =>
                console.log("Tooltip clicked", id),
            );
            setMap({ provider, manager });
        })().catch(console.error);

        return () => {
            disposed = true;
            dispose();
        };
    }, []);

    // Sync the markers to the map after React has rendered their elements.
    useEffect(() => {
        if (!map || markers.length === 0) return;
        map.manager.insertMarkers(markers.map(toMarkerOptions)).catch(console.error);
    }, [map, markers]);

    const onUpdate = () => {
        if (!map) return;

        const ids = new Set(markers.map((marker) => marker.id));
        const added = generateMarkers(map.provider.getBounds())
            .filter((point) => !ids.has(point.id))
            .map((point) => ({ ...point, elements: createMarkerElements() }));

        if (added.length > 0) setMarkers([...markers, ...added]);
    };

    const onRemove = () => {
        if (!map) return;
        map.manager
            .clearMarkers()
            .then(() => setMarkers([]))
            .catch(console.error);
    };

    return (
        <>
            <div className="map" ref={containerRef} />
            {markers.map((marker) => (
                <MarkerPortals key={marker.id} marker={marker} />
            ))}
            <div className="buttons">
                <button className="button" onClick={onUpdate} disabled={!map}>
                    Update Markers
                </button>
                <button className="button" onClick={onRemove} disabled={!map}>
                    Remove Markers
                </button>
            </div>
        </>
    );
}

export default App;

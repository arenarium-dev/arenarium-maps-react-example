import { useEffect, useRef, useState } from "react";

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

function Pin() {
    return (
        <div
            style={{
                width: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: "blue",
            }}
        ></div>
    );
}

function Tooltip({ id }: { id: string }) {
    return (
        <div
            style={{
                width: 96,
                height: 64,
                borderRadius: 12,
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
                width: 156,
                height: 128,
                borderRadius: 16,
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

function App() {
    const mapContainer = useRef<HTMLDivElement>(null);
    const mapManager = useRef<MapManager>(null);
    const mapProvider = useRef<MaplibreProvider>(null);

    const [mapMarkers, setMapMarkers] = useState<MapMarkerOptions[]>([]);

    const markerRefs = useRef<MapMarkerOptions[]>([]);
    const pinRefs = useRef<(HTMLDivElement | null)[]>([]);
    const tooltipRefs = useRef<(HTMLDivElement | null)[]>([]);
    const popupRefs = useRef<(HTMLDivElement | null)[]>([]);

    useEffect(() => {
        if (mapProvider.current) return; // initialize map only once
        if (mapContainer.current == null) return;
        const container = mapContainer.current;

        (async () => {
            const library = await MapLibrary.load(import.meta.env.VITE_API_KEY);
            const provider = await MaplibreProvider.create({
                container,
                style: MaplibreLightStyle,
                center: { lat: 51.505, lng: -0.09 },
                zoom: 8,
            });
            const handle = await library.provider.adapt(provider);
            const manager = await library.manager.create(handle);
            manager.on("marker_click", ({ id }) =>
                console.log("Tooltip clicked", id),
            );

            mapProvider.current = provider;
            mapManager.current = manager;
        })();
    }, []);

    useEffect(() => {
        if (!mapMarkers.length) return;
        console.log("Updating markers", mapMarkers.length);

        // Attach DOM elements now that refs are populated after render
        mapMarkers.forEach((marker, index) => {
            const pinEl = pinRefs.current[index];
            const tooltipEl = tooltipRefs.current[index];
            const popupEl = popupRefs.current[index];

            if (pinEl && marker.pin) marker.pin.element = pinEl;
            if (tooltipEl) marker.tooltip.element = tooltipEl;
            if (popupEl && marker.popup) marker.popup.element = popupEl;
        });

        mapManager.current?.insertMarkers(mapMarkers);
    }, [mapMarkers]);

    const onUpdate = async () => {
        console.log("Updating markers", mapManager.current);
        if (!mapProvider.current) return;
        const bounds = mapProvider.current.getBounds();
        const markers = new Array<MapMarkerOptions>();

        const centers = [
            { lat: 51.505, lng: -0.09 },
            { lat: 45, lng: 22 },
            { lat: 52.52, lng: 13.409 },
            { lat: 48.8566, lng: 2.3522 },
        ];
        const radius = 10;
        const count = 64;
        const limit = 64;

        let randomPrev = 1;
        const random = () => {
            const val = (randomPrev * 16807) % 2147483647;
            randomPrev = val;
            return val / 2147483647;
        };

        let cnt = 0;

        for (let i = 0; i < count; i++) {
            const index = Math.floor(random() * count);
            const distance = radius / (count - index);
            const center = centers[index % centers.length];

            const lat = center.lat + distance * (-1 + random() * 2);
            const lng = center.lng + distance * (-1 + random() * 2);
            if (
                lat < bounds.sw.lat ||
                bounds.ne.lat < lat ||
                lng < bounds.sw.lng ||
                bounds.ne.lng < lng
            )
                continue;
            if (cnt++ >= limit) break;

            markers.push({
                id: i.toString(),
                rank: i + 1,
                lat: lat,
                lng: lng,
                tooltip: {
                    dimensions: {
                        size: { height: 64, width: 96 },
                        padding: 8,
                        margin: 8,
                    },
                    style: {
                        radius: 12,
                    },
                },
                pin: {
                    dimensions: {
                        radius: 8,
                        stroke: 2,
                    },
                },
                popup: {
                    dimensions: {
                        size: { height: 128, width: 156 },
                        padding: 8,
                    },
                    style: {
                        radius: 16,
                    },
                },
            } as MapMarkerOptions);
        }

        pinRefs.current = new Array(markers.length).fill(null);
        tooltipRefs.current = new Array(markers.length).fill(null);
        popupRefs.current = new Array(markers.length).fill(null);
        markerRefs.current = markers;

        setMapMarkers(markers);
    };

    const onRemove = () => {
        if (!mapManager.current) return;
        mapManager.current.clearMarkers();
    };

    return (
        <>
            <div className="map" ref={mapContainer}></div>
            {mapMarkers.map((marker, index) => (
                <div key={marker.id}>
                    <div
                        ref={(el) => {
                            pinRefs.current[index] = el;
                        }}
                    >
                        <Pin key={marker.id} />
                    </div>
                    <div
                        ref={(el) => {
                            tooltipRefs.current[index] = el;
                        }}
                    >
                        <Tooltip key={marker.id} id={marker.id} />
                    </div>
                    <div
                        ref={(el) => {
                            popupRefs.current[index] = el;
                        }}
                    >
                        <Popup key={marker.id} id={marker.id} />
                    </div>
                </div>
            ))}
            <div className="buttons">
                <button className="button" onClick={onUpdate}>
                    {" "}
                    Update Markers{" "}
                </button>
                <button className="button" onClick={onRemove}>
                    {" "}
                    Remove Markers{" "}
                </button>
            </div>
        </>
    );
}

export default App;

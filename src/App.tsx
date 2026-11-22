import { useCallback, useEffect, useRef, useState } from "react";

import {
    DEFAULT_SETTINGS,
    ExampleMap,
    type MarkerSettings,
} from "./lib/library";
import "@arenarium/maps-integration-maplibre/main.css";
import styles from "./App.module.css";

const DEFAULT_AMOUNT = 200;

function App() {
    const mapContainer = useRef<HTMLDivElement>(null);
    const busyRef = useRef(false);

    const [example, setExample] = useState<ExampleMap>();
    const [busy, setBusy] = useState(false);
    const [count, setCount] = useState(0);
    const [amount, setAmount] = useState(String(DEFAULT_AMOUNT));
    const [selected, setSelected] = useState<string>();
    const [settings, setSettings] = useState<MarkerSettings>(DEFAULT_SETTINGS);

    /** Runs an action on the map, one at a time, and updates the marker count after it. */
    const run = useCallback(
        async (map: ExampleMap, action: (map: ExampleMap) => Promise<void>) => {
            if (busyRef.current) return;
            busyRef.current = true;
            setBusy(true);
            try {
                await action(map);
            } catch (error) {
                console.error(error);
            } finally {
                setCount(map.count);
                setSelected((id) => (id && map.has(id) ? id : undefined));
                busyRef.current = false;
                setBusy(false);
            }
        },
        [],
    );

    useEffect(() => {
        let disposed = false;
        let created: ExampleMap | undefined;

        ExampleMap.create(
            mapContainer.current!,
            import.meta.env.VITE_API_KEY,
            DEFAULT_SETTINGS,
            (id) => setSelected(id),
        )
            .then(async (map) => {
                if (disposed) return map.dispose();
                created = map;
                setExample(map);
                await run(map, (map) => map.addMarkers(DEFAULT_AMOUNT));
            })
            .catch((error) => console.error(error));

        return () => {
            disposed = true;
            created?.dispose();
        };
    }, [run]);

    const amountValue = Number(amount);
    const disabled = !example || busy;

    const selectRandom = () => {
        const id = example?.getRandomId();
        setSelected(id);
        if (id) example?.showTooltip(id);
    };

    const setSetting = <K extends keyof MarkerSettings>(
        key: K,
        value: MarkerSettings[K],
    ) => {
        if (!example) return;
        const next = { ...settings, [key]: value };
        setSettings(next);
        run(example, (map) => map.setSettings(next));
    };

    return (
        <>
            <div className={styles.map} ref={mapContainer}></div>

            <aside className={styles.panel}>
                <header>
                    <h1>@arenarium/maps</h1>
                    <p>React + MapLibre example</p>
                </header>

                <section>
                    <h2>Markers</h2>
                    <input
                        type="number"
                        min="1"
                        max="10000"
                        value={amount}
                        onChange={(e) => setAmount(e.currentTarget.value)}
                        disabled={disabled}
                    />
                    <div className={styles.row}>
                        <button
                            onClick={() =>
                                example &&
                                run(example, (map) => map.addMarkers(amountValue))
                            }
                            disabled={disabled || !(amountValue > 0)}
                        >
                            Add
                        </button>
                        <button
                            onClick={() =>
                                example && run(example, (map) => map.clearMarkers())
                            }
                            disabled={disabled || count === 0}
                        >
                            Clear
                        </button>
                    </div>
                </section>

                <section>
                    <h2>Orientation</h2>
                    <select
                        value={settings.orientation}
                        onChange={(e) =>
                            setSetting(
                                "orientation",
                                e.currentTarget.value as MarkerSettings["orientation"],
                            )
                        }
                        disabled={disabled}
                    >
                        <option value="dynamic">Dynamic</option>
                        <option value="centered">Centered</option>
                    </select>
                    <p className={styles.hint}>
                        How tooltips and popups are placed around markers.
                    </p>
                </section>

                <section>
                    <h2>Select</h2>
                    <p className={styles.hint}>
                        {selected ? (
                            <>
                                Selected marker <strong>#{selected}</strong>
                            </>
                        ) : (
                            "Click a tooltip to select its marker."
                        )}
                    </p>
                    <button
                        onClick={selectRandom}
                        disabled={disabled || count === 0}
                    >
                        Random
                    </button>
                </section>

                <section>
                    <h2>Popups</h2>
                    <div className={styles.row}>
                        <button
                            onClick={() => selected && example?.showPopup(selected)}
                            disabled={!selected || busy}
                        >
                            Show popup
                        </button>
                        <button
                            onClick={() => example?.hidePopup()}
                            disabled={!selected || busy}
                        >
                            Hide popup
                        </button>
                    </div>
                </section>
            </aside>
        </>
    );
}

export default App;

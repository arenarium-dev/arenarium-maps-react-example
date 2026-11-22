import styles from "./Popup.module.css";

type PopupProps = { id: string; rank: number; lat: number; lng: number };

export default function Popup({ id, rank, lat, lng }: PopupProps) {
    return (
        <div className={styles.popup}>
            <div className={styles.title}>Marker #{id}</div>
            <dl className={styles.list}>
                <dt>Rank</dt>
                <dd>{rank}</dd>
                <dt>Lat</dt>
                <dd>{lat.toFixed(5)}</dd>
                <dt>Lng</dt>
                <dd>{lng.toFixed(5)}</dd>
            </dl>
        </div>
    );
}

import styles from "./Tooltip.module.css";

export default function Tooltip({ id, rank }: { id: string; rank: number }) {
    return (
        <div className={styles.tooltip}>
            <div className={styles.title}>#{id}</div>
            <div className={styles.rank}>Rank {rank}</div>
        </div>
    );
}

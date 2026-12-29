import { Bell, Search } from "lucide-react";
import styles from "./Header.module.css";

interface HeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function Header({ title, description, action }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      <div className={styles.right}>
        <div className={styles.searchWrap}>
          <Search className={styles.searchIcon} />
          <input className={styles.searchInput} placeholder="Search..." />
        </div>
        <button className={styles.notifBtn} aria-label="Notifications">
          <Bell />
          <span className={styles.notifDot} />
        </button>
        {action}
      </div>
    </header>
  );
}

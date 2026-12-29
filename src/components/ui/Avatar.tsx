import styles from "./Avatar.module.css";

type AvatarSize = "sm" | "md" | "lg" | "xl";

interface AvatarProps {
  src?: string; initials?: string; size?: AvatarSize; className?: string;
}

export function Avatar({ src, initials, size = "md", className = "" }: AvatarProps) {
  return (
    <div className={[styles.avatar, styles[size], className].filter(Boolean).join(" ")}>
      {src ? <img src={src} alt={initials} /> : <span>{initials}</span>}
    </div>
  );
}

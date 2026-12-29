import Image from "next/image";
import type { WorkshopPhoto } from "@/lib/workshop-content";
import styles from "./Photo.module.css";

/* A cropped 3:2 photo. `sizes` is the rendered width, so phones don't download
 * the desktop file. */
export function Photo({
  photo,
  sizes,
  priority = false,
  className = "",
}: {
  photo: WorkshopPhoto;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`${styles.photo} ${className}`}>
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} priority={priority} />
    </div>
  );
}

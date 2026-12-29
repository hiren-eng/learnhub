import styles from "./Label.module.css";

export function Label({ children, className = "", ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={[styles.label, className].filter(Boolean).join(" ")} {...props}>
      {children}
    </label>
  );
}

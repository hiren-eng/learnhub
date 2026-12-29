"use client";
import { createContext, useContext, useState } from "react";
import styles from "./Tabs.module.css";

const TabsCtx = createContext<{ active: string; setActive: (v: string) => void }>({
  active: "", setActive: () => {},
});

export function Tabs({ defaultValue, children, className = "" }: { defaultValue: string; children: React.ReactNode; className?: string }) {
  const [active, setActive] = useState(defaultValue);
  return (
    <TabsCtx.Provider value={{ active, setActive }}>
      <div className={[styles.root, className].filter(Boolean).join(" ")}>{children}</div>
    </TabsCtx.Provider>
  );
}

export function TabsList({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={[styles.list, className].filter(Boolean).join(" ")} role="tablist">{children}</div>;
}

export function TabsTrigger({ value, children }: { value: string; children: React.ReactNode }) {
  const { active, setActive } = useContext(TabsCtx);
  return (
    <button
      role="tab"
      aria-selected={active === value}
      className={[styles.trigger, active === value ? styles.triggerActive : ""].join(" ")}
      onClick={() => setActive(value)}
    >
      {children}
    </button>
  );
}

export function TabsContent({ value, children, className = "" }: { value: string; children: React.ReactNode; className?: string }) {
  const { active } = useContext(TabsCtx);
  const isActive = active === value;
  // `hidden` (not just a class) keeps an inactive panel closed even when the
  // page passes its own `display:` via className — a page stylesheet loading
  // after this one would otherwise win the cascade and show every panel at once.
  return (
    <div
      role="tabpanel"
      hidden={!isActive}
      className={[isActive ? styles.panelActive : styles.panel, className].filter(Boolean).join(" ")}
    >
      {children}
    </div>
  );
}

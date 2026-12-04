import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { AppData } from "../core/models";
import { defaults, loadData, saveData } from "../services/storage";
import i18n from "../i18n";

interface Store {
  data: AppData;
  update: (fn: (data: AppData) => AppData) => void;
  replace: (data: AppData) => void;
  reset: () => void;
  storageFailed: boolean;
}
const Context = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const initial = useRef<ReturnType<typeof loadData> | null>(null);
  if (!initial.current) {
    try {
      initial.current = loadData(window.localStorage, navigator.language);
    } catch {
      initial.current = { data: defaults(navigator.language), failed: true };
    }
  }
  const [data, setData] = useState(initial.current.data);
  const ref = useRef(data);
  const [storageFailed, setFailed] = useState(initial.current.failed);
  const replace = useCallback((next: AppData) => {
    ref.current = next;
    setData(next);
    try {
      if (!saveData(localStorage, next)) setFailed(true);
    } catch {
      setFailed(true);
    }
  }, []);
  const update = useCallback(
    (fn: (data: AppData) => AppData) => replace(fn(ref.current)),
    [replace],
  );
  useEffect(() => {
    void i18n.changeLanguage(data.settings.language);
    document.documentElement.lang = data.settings.language;
  }, [data.settings.language]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        data.settings.theme === "system"
          ? media.matches
            ? "dark"
            : "light"
          : data.settings.theme;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [data.settings.theme]);
  return (
    <Context.Provider
      value={{
        data,
        update,
        replace,
        reset: () => replace(defaults(data.settings.language)),
        storageFailed,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error("Missing store");
  return store;
}

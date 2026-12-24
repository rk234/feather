import { createContext, state } from "feather";
import logo from "../../../assets/logo.svg";
import logoDark from "../../../assets/logo-dark.svg";
import moon from "./moon.svg";
import sun from "./sun.svg";

type Theme = {
  dark: () => boolean;
  toggle: () => void;
};

// `dark` is a getter, so components that read it update when the theme changes.
const [ThemeProvider, useTheme] = createContext<Theme>();

export function App() {
  const [dark, setDark] = state(false);

  return (
    <ThemeProvider value={{ dark, toggle: () => setDark(!dark()) }}>
      <Page />
    </ThemeProvider>
  );
}

function Page() {
  // Read context while the component is being set up, not in an event handler.
  const { dark } = useTheme()!;

  return (
    <div className={() => `min-h-dvh transition-colors ${dark() ? "bg-night" : "bg-white"}`}>
      <div className="mx-auto max-w-2xl px-5 py-8">
        <Header />
        <main className="mt-16">
          <Placeholder className="h-8 w-2/3" />
          <Placeholder className="mt-6 h-4" />
          <Placeholder className="mt-3 h-4" />
          <Placeholder className="mt-3 h-4 w-4/5" />
          <div className="mt-10 grid grid-cols-2 gap-5">
            <Placeholder className="h-40" />
            <Placeholder className="h-40" />
          </div>
        </main>
      </div>
    </div>
  );
}

function Header() {
  const { dark, toggle } = useTheme()!;

  return (
    <header className="flex items-center justify-between">
      <img className="w-32" src={() => (dark() ? logoDark : logo)} alt="feather" />
      <button
        className="-mr-2 cursor-pointer rounded-lg p-2 hover:bg-brand/15"
        aria-label={() => (dark() ? "Switch to light mode" : "Switch to dark mode")}
        onClick={toggle}
      >
        <img className="size-6" src={() => (dark() ? sun : moon)} alt="" />
      </button>
    </header>
  );
}

function Placeholder({ className }: { className: string }) {
  const { dark } = useTheme()!;

  return (
    <div
      className={() =>
        `rounded-lg transition-colors ${dark() ? "bg-white/15" : "bg-ink/10"} ${className}`
      }
    />
  );
}

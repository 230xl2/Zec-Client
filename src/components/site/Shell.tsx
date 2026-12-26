import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeftRight,
  ArrowRight,
  AtSign,
  Bot,
  Calculator,
  Code2,
  Coins,
  FileCode2,
  Hourglass,
  LayoutGrid,
  Link2,
  Map as MapIcon,
  Menu,
  Moon,
  Pickaxe,
  BookOpen,
  ScanSearch,
  ScrollText,
  Search,
  Send,
  Server,
  ShieldCheck,
  Sun,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SITE_LINKS, type SiteLink } from "@/lib/site-links";
import { fetchZcashStats } from "@/lib/zcash-stats";
import { cn } from "@/lib/utils";
import sentinel from "@/assets/sentinel-dither.png.asset.json";
import { LogoFull, LogoMark } from "./Logo";

const EXPLORE = [
  { to: "/", label: "Overview", icon: LayoutGrid },
  { to: "/tools", label: "Tools", icon: Wrench },
  { to: "/network", label: "Network", icon: Activity },
  { to: "/how-it-works", label: "How it works", icon: FileCode2 },
  { to: "/roadmap", label: "Roadmap", icon: MapIcon },
  { to: "/whitepaper", label: "Whitepaper", icon: ScrollText },
  { to: "/glossary", label: "Glossary", icon: BookOpen },
] as const;

const TOOLS = [
  { to: "/client", label: "Zec Client", icon: Server },
  { to: "/shield", label: "Zec Shield", icon: ShieldCheck },
  { to: "/scan", label: "Zec Scan", icon: ScanSearch },
  { to: "/fee", label: "Zec Fee", icon: Calculator },
  { to: "/convert", label: "Zec Convert", icon: ArrowLeftRight },
  { to: "/halving", label: "Zec Halving", icon: Hourglass },
  { to: "/supply", label: "Zec Supply", icon: Coins },
  { to: "/mining", label: "Zec Mining", icon: Pickaxe },
  { to: "/pay", label: "Zec Pay", icon: Send },
  { to: "/mcp-console", label: "Zec MCP", icon: Bot },
] as const;

const LINK_ICONS: Record<string, LucideIcon> = {
  github: Code2,
  x: AtSign,
};

export function useTheme() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const isDark = window.localStorage.getItem("zec-theme") !== "light";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.classList.toggle("light", !isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.classList.toggle("light", !next);
    window.localStorage.setItem("zec-theme", next ? "dark" : "light");
  };

  return { dark, toggle };
}

type Theme = ReturnType<typeof useTheme>;

function Chip({ children }: { children: ReactNode }) {
  return (
    <p className="label-caps inline-block bg-panel-foreground px-1.5 py-1 text-[13px] text-panel">
      {children}
    </p>
  );
}

function Row({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="flex items-center gap-4 py-1.5">
      <Icon className="size-4 shrink-0" strokeWidth={1.5} />
      <span className="label-caps text-[15px] whitespace-nowrap">{children}</span>
      <span className="h-px min-w-4 flex-1 border-b border-dotted border-panel-border" />
    </span>
  );
}

/** A project link, or a labelled placeholder that is not clickable while its URL is unknown. */
export function ProjectLink({ link, className }: { link: SiteLink; className?: string }) {
  const Icon = LINK_ICONS[link.id] ?? Link2;
  if (link.href) {
    return (
      <a
        href={link.href}
        target="_blank"
        rel="noreferrer"
        className={cn("block hover:opacity-70", className)}
      >
        <Row icon={Icon}>{link.label}</Row>
      </a>
    );
  }
  return (
    <span
      className={cn("block cursor-not-allowed", className)}
      aria-disabled="true"
      title={`${link.label}: placeholder until the real link is added`}
    >
      <span className="flex items-center gap-4 py-1.5">
        <Icon className="size-4 shrink-0 opacity-75" strokeWidth={1.5} />
        <span className="label-caps text-[15px] whitespace-nowrap opacity-75">{link.label}</span>
        <span className="h-px min-w-4 flex-1 border-b border-dotted border-current opacity-30" />
        <span className="label-caps border border-dashed border-current px-1.5 py-1 text-[11px]">
          Placeholder
        </span>
      </span>
    </span>
  );
}

function NavContent({
  theme,
  onNavigate,
  onSearch,
}: {
  theme: Theme;
  onNavigate?: () => void;
  onSearch: () => void;
}) {
  return (
    <div className="relative z-10 flex min-h-full flex-col gap-8 p-6 text-panel-foreground">
      <Link to="/" onClick={onNavigate} className="block">
        <LogoFull className="w-48 max-w-full" />
      </Link>

      <Button
        asChild
        className="label-caps h-9 w-full justify-between bg-panel-foreground px-3 text-[15px] text-panel shadow-none hover:bg-panel-foreground/85"
      >
        <Link to="/tools" onClick={onNavigate}>
          Open the tools <ArrowRight />
        </Link>
      </Button>

      <button
        type="button"
        onClick={() => {
          onNavigate?.();
          onSearch();
        }}
        className="-mt-4 flex h-9 w-full items-center gap-3 border border-panel-border px-3 text-left hover:border-panel-foreground"
      >
        <Search className="size-4 shrink-0" strokeWidth={1.5} />
        <span className="label-caps text-[15px]">Quick search</span>
        <kbd className="ml-auto font-mono text-[11px] text-panel-muted">Ctrl K</kbd>
      </button>

      <nav aria-label="Explore">
        <Chip>Explore</Chip>
        <ul className="mt-4">
          {EXPLORE.map((item) => (
            <li key={item.to}>
              <Link to={item.to} onClick={onNavigate} className="block hover:text-primary">
                <Row icon={item.icon}>{item.label}</Row>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Tools">
        <Chip>Tools</Chip>
        <ul className="mt-4">
          {TOOLS.map((item) => (
            <li key={item.to}>
              <Link to={item.to} onClick={onNavigate} className="block hover:text-primary">
                <Row icon={item.icon}>{item.label}</Row>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div>
        <Chip>Links</Chip>
        <ul className="mt-4" aria-label="Project links">
          {SITE_LINKS.map((link) => (
            <li key={link.id}>
              <ProjectLink link={link} />
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={theme.toggle}
        aria-label={theme.dark ? "Switch to light mode" : "Switch to dark mode"}
        className="mt-auto flex items-center gap-4 pt-4 text-left hover:text-primary"
      >
        {theme.dark ? (
          <Sun className="size-4" strokeWidth={1.5} />
        ) : (
          <Moon className="size-4" strokeWidth={1.5} />
        )}
        <span className="label-caps text-[15px]">{theme.dark ? "Light mode" : "Dark mode"}</span>
      </button>
    </div>
  );
}

function PanelArt({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("dither-art pointer-events-none absolute", className)}
      style={{ maskImage: `url(${sentinel.url})`, backgroundColor: "var(--panel-foreground)" }}
    />
  );
}

export function Sidebar({ theme, onSearch }: { theme: Theme; onSearch: () => void }) {
  return (
    <aside className="panel-dots fixed inset-y-0 left-0 z-30 hidden w-75 overflow-y-auto bg-panel lg:block print:hidden">
      <PanelArt className="inset-x-0 bottom-0 h-[45%] opacity-10" />
      <NavContent theme={theme} onSearch={onSearch} />
    </aside>
  );
}

export function MobileBar({ theme, onSearch }: { theme: Theme; onSearch: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 bg-panel px-4 text-panel-foreground lg:hidden print:hidden">
      <Link to="/" className="flex min-w-0 items-center gap-2.5">
        <LogoMark className="size-8 shrink-0" />
        <span className="truncate font-display text-2xl">Zec Client</span>
      </Link>
      <div className="flex shrink-0 items-center">
        <button
          type="button"
          aria-label="Quick search"
          onClick={onSearch}
          className="grid size-10 place-items-center"
        >
          <Search className="size-5" />
        </button>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open menu"
              className="grid size-10 place-items-center"
            >
              <Menu className="size-5" />
            </button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="panel-dots w-75 overflow-y-auto border-panel-border bg-panel p-0 text-panel-foreground"
          >
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">
              Site sections, tools and project links
            </SheetDescription>
            <NavContent theme={theme} onNavigate={() => setOpen(false)} onSearch={onSearch} />
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

const int = new Intl.NumberFormat("en-US");

export function RightPanel() {
  const { data } = useQuery({
    queryKey: ["zcash-stats"],
    queryFn: fetchZcashStats,
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: 1,
  });

  return (
    <aside className="fixed inset-y-0 right-0 z-30 hidden w-85 overflow-hidden bg-panel text-panel-foreground min-[1500px]:block print:hidden">
      <PanelArt className="inset-x-0 top-[52%] bottom-0 opacity-45" />
      <div className="relative z-10 p-8">
        <p className="label-caps text-[15px] text-panel-muted">// Mainnet</p>
        <h2 className="mt-12 text-7xl leading-[0.88]">
          Run the
          <br />
          Tools
        </h2>
        <p className="mt-6 text-sm leading-relaxed text-panel-muted">
          Ten tools that work in this page, on live Zcash data. An address you check never leaves
          your browser.
        </p>
        <Button
          asChild
          className="label-caps mt-6 h-9 bg-panel-foreground px-3 text-[15px] text-panel shadow-none hover:bg-panel-foreground/85"
        >
          <Link to="/shield">Check an address</Link>
        </Button>
        <dl className="mt-8 border-t border-dotted border-panel-border pt-4">
          <dt className="label-caps text-[13px] text-panel-muted">Block height</dt>
          <dd className="mt-1 font-mono text-2xl tabular-nums">
            {data ? int.format(data.height) : "—"}
          </dd>
        </dl>
      </div>
    </aside>
  );
}

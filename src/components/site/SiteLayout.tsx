import { useEffect, useState, type ReactNode } from "react";
import { CommandMenu } from "./CommandMenu";
import { LogoMark } from "./Logo";
import { MobileBar, RightPanel, Sidebar, useTheme } from "./Shell";

/** The shared chrome for every page: navigation, live network panel and footer. */
export function SiteLayout({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const [searching, setSearching] = useState(false);
  const openSearch = () => setSearching(true);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div id="top" className="min-h-screen">
      <Sidebar theme={theme} onSearch={openSearch} />
      <RightPanel />
      <MobileBar theme={theme} onSearch={openSearch} />
      <CommandMenu open={searching} onOpenChange={setSearching} />

      <div className="lg:pl-75 min-[1500px]:pr-85 print:pr-0! print:pl-0!">
        <main>{children}</main>
        <footer className="border-t">
          <div className="flex flex-col gap-4 px-5 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-10">
            <div className="flex items-center gap-2.5 text-foreground">
              <LogoMark className="size-7" />
              <span className="font-display text-2xl">Zec Client</span>
            </div>
            <p className="max-w-xl sm:text-right">
              An independent project. Not affiliated with Electric Coin Co., the Zcash Foundation or
              Zcash Community Grants.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}

export function PageIntro({
  label,
  title,
  body,
  status,
}: {
  label: string;
  title: string;
  body: string;
  status?: string;
}) {
  return (
    <section className="px-5 pt-8 pb-12 sm:px-10">
      <p className="section-label">{label}</p>
      <h1 className="mt-8 max-w-3xl text-[clamp(3.5rem,8vw,6.5rem)] leading-[0.88]">{title}</h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed">{body}</p>
      {status ? <p className="label-caps mt-5 text-sm leading-snug text-link">{status}</p> : null}
    </section>
  );
}

import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ScanSearch } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { scanTarget, searchPages, type SitePage } from "@/lib/site-search";

const GROUPS = ["Tools", "Explore"] as const;

/** Quick search: jump to any page, or type a block height or ID to open it in Zec Scan. */
export function CommandMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [text, setText] = useState("");
  const navigate = useNavigate();
  const pages = searchPages(text);
  const target = scanTarget(text);

  const change = (next: boolean) => {
    if (!next) setText("");
    onOpenChange(next);
  };

  const go = (page: SitePage) => {
    change(false);
    void navigate({ to: page.path });
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="top-[12vh] translate-y-0 gap-0 overflow-hidden p-0 sm:rounded-none">
        <DialogTitle className="sr-only">Quick search</DialogTitle>
        <DialogDescription className="sr-only">
          Jump to a page or tool, or type a block height or transaction ID to look it up.
        </DialogDescription>
        <Command shouldFilter={false} className="rounded-none font-mono">
          <CommandInput
            value={text}
            onValueChange={setText}
            placeholder="Search tools, or type a block height or ID"
            aria-label="Quick search"
          />
          <CommandList className="max-h-[60vh]">
            {target === null && pages.length === 0 ? <CommandEmpty>Nothing matches. Try a tool name.</CommandEmpty> : null}
            {target !== null ? (
              <CommandGroup heading="Look up">
                <CommandItem
                  value="scan-lookup"
                  onSelect={() => {
                    change(false);
                    void navigate({ to: "/scan", search: { q: target } });
                  }}
                >
                  <ScanSearch />
                  {typeof target === "number" ? `Open block ${target.toLocaleString("en-US")} in Zec Scan` : "Look up this ID in Zec Scan"}
                </CommandItem>
              </CommandGroup>
            ) : null}
            {GROUPS.map((group) => {
              const items = pages.filter((page) => page.group === group);
              return items.length > 0 ? (
                <CommandGroup key={group} heading={group}>
                  {items.map((page) => (
                    <CommandItem key={page.path} value={page.path} onSelect={() => go(page)}>
                      <span>{page.label}</span>
                      <span className="ml-auto text-xs text-muted-foreground">{page.path}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null;
            })}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

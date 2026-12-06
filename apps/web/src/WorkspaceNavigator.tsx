import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Search, X, type LucideIcon } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

type Destination = { to: string; label: string; icon: LucideIcon; group: string };

export default function WorkspaceNavigator({ items }: { items: Destination[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const results = items.filter((item) => `${item.label} ${item.group}`.toLowerCase().includes(query.trim().toLowerCase()));

  function open() {
    if (!dialog.current || dialog.current.open || document.querySelector("dialog[open]")) return;
    setQuery("");
    dialog.current.showModal();
    field.current?.focus();
  }

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k" || event.repeat || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      open();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <>
      <button ref={trigger} type="button" className="workspace-jump" aria-label="Find a workspace page" aria-haspopup="dialog" onClick={open} title="Find a workspace page (Ctrl+K or Command+K)">
        <Search size={16} aria-hidden="true" /><span>Find a page</span><kbd>Ctrl K</kbd>
      </button>
      <dialog ref={dialog} className="workspace-navigator" aria-labelledby="workspace-navigator-title" onClose={() => trigger.current?.focus()}>
        <div className="navigator-heading"><div><h2 id="workspace-navigator-title">Jump to a page</h2><p>Navigate your available workspace modules.</p></div><button type="button" aria-label="Close page navigator" onClick={() => dialog.current?.close()}><X size={18} /></button></div>
        <label className="search navigator-search"><Search aria-hidden="true" /><input ref={field} aria-label="Filter workspace pages" placeholder="Find a page…" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={event=>{if(event.key==="Enter" && results.length===1 && !event.nativeEvent.isComposing){event.preventDefault();dialog.current?.close();navigate(results[0].to);}}} /></label>
        <div className="navigator-results">
          {results.map(({ to, label, icon: Icon, group }) => <Link key={to} to={to} onClick={() => dialog.current?.close()}><span className="navigator-icon"><Icon aria-hidden="true" /></span><span><strong>{label}</strong><small>{group}</small></span><ArrowUpRight size={15} aria-hidden="true" /></Link>)}
          {!results.length && <p role="status" className="navigator-empty">No matching pages. Try a different search.</p>}
        </div>
        <div className="navigator-foot"><span role="status">{results.length} available {results.length === 1 ? "page" : "pages"}</span><span>{results.length===1 && <><kbd>Enter</kbd> to open · </>}<kbd>Esc</kbd> to close</span></div>
      </dialog>
    </>
  );
}

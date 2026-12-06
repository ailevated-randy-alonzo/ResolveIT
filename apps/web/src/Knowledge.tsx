import { Fragment, useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  BookOpen,
  ArrowUpRight,
  Plus,
  Search,
  ArrowLeft,
  LifeBuoy,
  X,
} from "lucide-react";
import { articleInput } from "../../../packages/shared/src/domain";
import {
  api,
  Header,
  State,
  Empty,
  Pager,
  KnowledgeSkeleton,
  ArticleSkeleton,
  type ArticleSummary,
  query,
  useAccount,
  useAction,
  useData,
  useDebouncedValue,
  day,
  type Article,
  type Category,
} from "./lib";
import { useOptions, Dialog } from "./TicketPages";

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function articleHeading(line: string) { return line.trim().match(/^(#{2,3})\s+(.+)$/); }

function ArticleContent({ body, prefix = "guide" }: { body: string; prefix?: string }) {
  const lines = body.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i].trim();
    if (!raw) {
      i++;
      continue;
    }
    const heading = articleHeading(raw);
    if (heading) {
      const Tag = heading[1].length === 3 ? "h3" : "h2";
      blocks.push(<Tag key={i} id={prefix+"-section-"+i} tabIndex={-1}>{renderInline(heading[2])}</Tag>);
      i++;
      continue;
    }
    if (/^>\s+/.test(raw)) {
      const noteLines: string[] = [];
      while (i < lines.length && /^>\s+/.test(lines[i].trim())) {
        noteLines.push(lines[i].trim().replace(/^>\s+/, ""));
        i++;
      }
      blocks.push(
        <div className="article-callout" key={"note-" + i}>
          {renderInline(noteLines.join(" "))}
        </div>,
      );
      continue;
    }
    if (/^[-*]\s+/.test(raw)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={"ul-" + i}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }
    if (/^\d+\.\s+/.test(raw)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={"ol-" + i}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{2,3}\s+|>\s+|[-*]\s+|\d+\.\s+)/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim());
      i++;
    }
    if (!para.length) { para.push(raw); i++; }
    blocks.push(<p key={"p-" + i}>{renderInline(para.join(" "))}</p>);
  }

  return <div className="article-prose">{blocks}</div>;
}

export function Knowledge() {
  const { user } = useAccount(),
    [params, setParams] = useSearchParams();

  const scope = params.get("scope") === "drafts" ? "drafts" : "published";
  const categoryId = params.get("categoryId") || "";
  const pg = Math.max(1, Number(params.get("page") || "1") || 1);
  const [searchText, setSearchText] = useState(params.get("q") || "");
  const debouncedQ = useDebouncedValue(searchText, 200);

  useEffect(() => {
    setSearchText(params.get("q") || "");
  }, [params]);

  useEffect(() => {
    const currentQ = params.get("q") || "";
    if (debouncedQ === currentQ) return;
    const next = new URLSearchParams(params);
    next.delete("page");
    if (debouncedQ.trim()) next.set("q", debouncedQ);
    else next.delete("q");
    setParams(next, { replace: true });
  }, [debouncedQ, params, setParams]);

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  const cats = useOptions<Category>("/categories");
  const r = useData<ArticleSummary[]>(
    "/articles?" +
      query({
        q: params.get("q") || "",
        scope,
        categoryId,
        page: pg,
      }),
  );

  const returnTo =
    "/app/knowledge" + (params.toString() ? "?" + params.toString() : "");

  return (
    <>
      <Header
        title="Knowledge base"
        sub="Find practical guides and answers from the service desk."
        action={
          user.role !== "REQUESTER" && (
            <Link className="primary button" to="/app/knowledge/new">
              <Plus />
              New article
            </Link>
          )
        }
      />
      <section className="panel knowledge-search-panel">
        {user.role !== "REQUESTER" && (
          <div className="tabs">
            {(["published", "drafts"] as const).map((s) => (
              <button
                type="button"
                className={scope === s ? "selected" : ""}
                aria-pressed={scope===s}
                key={s}
                onClick={() => setParam("scope", s === "published" ? "" : s)}
              >
                {s === "drafts" ? "Drafts" : "Published"}
              </button>
            ))}
          </div>
        )}
        <div className="filters">
          <label className="search">
            <Search aria-hidden="true" />
            <input
              aria-label="Search articles"
              placeholder="Search articles"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            {searchText && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setSearchText("");
                  setParam("q", "");
                }}
              >
                <X size={15} />
              </button>
            )}
          </label>
          <select
            aria-label="Filter category"
            value={categoryId}
            onChange={(e) => setParam("categoryId", e.target.value)}
          >
            <option value="">All categories</option>
            {cats?.rows?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {(searchText || categoryId) && (
            <button
              type="button"
              className="btn-sm"
              onClick={() => {
                setSearchText("");
                setParams(scope === "drafts" ? { scope: "drafts" } : {});
              }}
            >
              Clear filters
            </button>
          )}
        </div>
        {cats?.error && <State error={cats.error} />}
      </section>
      <div className="knowledge-results"><strong>{scope==="drafts"?"Draft articles":"Published guides"}</strong><span role="status">{r.meta ? `${r.meta.total} ${r.meta.total===1?"article":"articles"}` : r.error?"Unable to load articles":"Loading articles…"}</span></div>
      {r.error ? (
        <State error={r.error} retry={r.refresh} />
      ) : !r.data ? (
        <KnowledgeSkeleton />
      ) : r.data.length ? (
        <div className="article-grid">
          {r.data.map((a) => (
            <Link
              to={"/app/knowledge/" + a.id}
              state={{ from: returnTo }}
              className="article-card"
              key={a.id}
            >
              <div className="article-card-top">
                <span className="icon-tile blue" aria-hidden="true">
                  <BookOpen />
                </span>
                <span className="chip">{a.category.name}</span>
              </div>
              <h2>{a.title}</h2>
              <p className="article-excerpt">
                {a.excerpt?.trim() ||
                  "Open this guide to view its full content."}
              </p>
              <div className="article-card-foot">
                <span>Updated {day(a.updatedAt)}</span>
                <span className="read-cue">
                  Read guide <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <section className="panel">
          <Empty title="No matching articles">
            Try a different keyword or category filter.
          </Empty>
        </section>
      )}
      <Pager meta={r.meta} set={(nextPg) => setParam("page", String(nextPg))} />
    </>
  );
}

export function ArticlePage() {
  const { id } = useParams(),
    loc = useLocation(),
    r = useData<Article>("/articles/" + id),
    { user } = useAccount(),
    act = useAction(),
    nav = useNavigate(),
    [confirm, set] = useState("");

  if (r.error) return <State error={r.error} retry={r.refresh} />;
  if (!r.data) return <ArticleSkeleton />;

  const a = r.data,
    headings = a.body.split(/\r?\n/).flatMap((line,i)=>{const match=articleHeading(line);return match?[{id:"guide-section-"+i,label:match[2],depth:match[1].length}]:[];}),
    can =
      user.role === "ADMIN" ||
      (user.role === "TECHNICIAN" && a.authorId === user.id);

  const returnTo =
    (loc.state as { from?: string } | null)?.from || "/app/knowledge";

  return (
    <div className="article-layout">
      <Link className="back" to={returnTo}>
        <ArrowLeft />
        Knowledge base
      </Link>
      <Header
        title={a.title}
        sub="Knowledge base · Troubleshooting guide"
        action={
          can && (
            <div className="actions">
              {a.status === "DRAFT" && (
                <Link className="button" to={"/app/knowledge/" + id + "/edit"}>
                  Edit draft
                </Link>
              )}
              {(a.status === "DRAFT"
                ? ["Publish", "Delete"]
                : ["Unpublish"]
              ).map((s) => (
                <button
                  type="button"
                  key={s}
                  className={
                    s === "Publish"
                      ? "primary"
                      : s === "Delete"
                        ? "danger-btn"
                        : undefined
                  }
                  onClick={() => set(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          )
        }
      />
      <div className={"knowledge-reading-layout"+(headings.length?" has-outline":"")}>
      <article className="panel pad knowledge-reader">
        <div className="article-meta-bar">
          <span className={"chip " + a.status}>
            <i aria-hidden="true" />
            {a.status === "DRAFT" ? "Draft" : "Published"}
          </span>
          <span className="chip">{a.category.name}</span>
          <small>
            Author: {a.author.name} · Updated {day(a.updatedAt)}
          </small>
        </div>
        <ArticleContent body={a.body} />
      </article>
      {headings.length>0 && <nav className="panel article-outline" aria-label="In this article"><strong>In this article</strong>{headings.map(h=><button key={h.id} type="button" data-depth={h.depth} onClick={()=>{const el=document.getElementById(h.id);el?.focus({preventScroll:true});el?.scrollIntoView({block:"start"});}}>{h.label}</button>)}</nav>}
      </div>
      {a.status === "PUBLISHED" && (
        <aside className="support-cta" aria-label="Need more help">
          <div>
            <h3>Still need help with this issue?</h3>
            <small>
              Submit a support request and a service desk technician will assist
              you.
            </small>
          </div>
          <Link className="button" to="/app/tickets/new">
            <LifeBuoy size={16} aria-hidden="true" />
            Submit a ticket
          </Link>
        </aside>
      )}
      {confirm && (
        <Dialog
          title={confirm + " article"}
          description={
            confirm === "Delete"
              ? "This action cannot be undone."
              : confirm === "Publish"
                ? "Published articles become visible to all service desk users."
                : "Unpublishing moves this guide back to Drafts."
          }
          close={() => {
            set("");
            act.clear();
          }}
        >
          {act.feedback}
          <p>
            {confirm === "Delete"
              ? "Permanently delete this draft?"
              : confirm + " this article?"}
          </p>
          <div className="dialog-actions">
            <button
              type="button"
              disabled={act.busy}
              onClick={() => {
                set("");
                act.clear();
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              className={confirm === "Delete" ? "danger-btn" : "primary"}
              disabled={act.busy}
              onClick={() =>
                void act.run(
                  async () => {
                    if (confirm === "Delete") {
                      await api("/articles/" + id, "DELETE");
                      nav("/app/knowledge");
                    } else {
                      await api(
                        "/articles/" + id + "/" + confirm.toLowerCase(),
                        "POST",
                      );
                      set("");
                      r.refresh();
                    }
                  },
                  confirm === "Delete"
                    ? "Draft deleted."
                    : confirm === "Publish"
                      ? "Article published."
                      : "Article unpublished.",
                )
              }
            >
              Confirm
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

export function ArticleEditor() {
  const { id } = useParams(),
    r = useData<Article>(id ? "/articles/" + id : null),
    { user } = useAccount(),
    cats = useOptions<Category>("/categories"),
    nav = useNavigate(),
    act = useAction(),
    [bodyDraft, setBodyDraft] = useState<string | null>(null);

  if (user.role === "REQUESTER")
    return (
      <Empty title="Access restricted">
        Only authors can manage knowledge articles.
      </Empty>
    );
  if (id && r.error) return <State error={r.error} retry={r.refresh} />;
  if (id && !r.data) return <ArticleSkeleton />;

  const a = r.data;
  if (
    a &&
    (a.status !== "DRAFT" || (user.role !== "ADMIN" && a.authorId !== user.id))
  )
    return <Empty title="Editing unavailable" />;

  return (
    <>
      <Link className="back" to={id ? "/app/knowledge/" + id : "/app/knowledge"}>
        <ArrowLeft />
        {id ? "Back to article" : "Knowledge base"}
      </Link>
      <Header
        title={id ? "Edit draft" : "New knowledge article"}
        sub="Save a draft before publishing it to the workspace."
      />
      <div className="guided-form-layout article-editor-layout">
      <section className="panel form-panel guided-form">
        <div className="form-section-title"><BookOpen aria-hidden="true"/><div><h2>Article content</h2><p>Write a structured guide and review its formatting before saving.</p></div></div>
        {act.feedback}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fields = Object.fromEntries(new FormData(e.currentTarget));
            void act.run(async () => {
              const data = articleInput.parse(fields);
              const row = await api<Article>(
                id ? "/articles/" + id : "/articles",
                id ? "PATCH" : "POST",
                data,
              );
              nav("/app/knowledge/" + (id ?? row.data.id));
            }, "Draft saved.");
          }}
        >
          <label>
            Title
            <input
              name="title"
              required
              minLength={5}
              maxLength={150}
              defaultValue={a?.title}
              placeholder="e.g., Reconnect a dropped VPN session"
            />
          </label>
          <label>
            Category
            <select
              key={cats?.rows ? "ready" : "loading"}
              name="categoryId"
              defaultValue={a?.categoryId || ""}
              required
            >
              <option value="">Select category</option>
              {a && !cats?.rows?.some((c) => c.id === a.categoryId) && (
                <option value={a.categoryId}>{a.category.name}</option>
              )}
              {cats?.rows?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {cats?.error && <State error={cats.error} />}
          <label>
            Article body
            <textarea
              name="body"
              aria-label="Article body"
              rows={12}
              minLength={20}
              maxLength={20000}
              required
              value={bodyDraft ?? a?.body ?? ""}
              onChange={e=>setBodyDraft(e.target.value)}
              placeholder="Include symptoms, troubleshooting steps, verification, and escalation guidance…"
            />
            <span className="editor-body-meta"><span className="field-hint">Supports headings, lists and callouts. HTML is rendered as plain text.</span><span>{(bodyDraft ?? a?.body ?? "").length} / 20000</span></span>
          </label>
          <div className="actions">
            <button className="primary" disabled={act.busy || !cats?.rows}>
              Save draft
            </button>
            <Link
              className="button"
              to={id ? "/app/knowledge/" + id : "/app/knowledge"}
            >
              Cancel
            </Link>
          </div>
        </form>
      </section>
      <aside className="panel guided-form-aside article-editor-preview" aria-label="Article writing guidance">
        <div className="guidance-heading"><BookOpen aria-hidden="true"/><h2>Writing a guide</h2></div>
        <p>Use clear headings and numbered instructions so readers can follow a troubleshooting process.</p>
        <div className="format-examples"><code>## Symptoms</code><code>## Troubleshooting steps</code><code>1. First action</code><code>&gt; Important note</code></div>
        <details className="editor-preview" open><summary>Live preview</summary>{(bodyDraft ?? a?.body ?? "").trim()?<ArticleContent body={bodyDraft ?? a?.body ?? ""} prefix="preview"/>:<p className="muted">Your formatted article appears here as you type.</p>}</details>
      </aside>
      </div>
    </>
  );
}

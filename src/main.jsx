import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Compass,
  Globe2,
  Heart,
  CalendarDays,
  ShoppingCart,
  Plus,
  Search,
  Shuffle,
  Leaf,
  Zap,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  ArrowUpRight,
  X,
  ArrowRight,
  ChefHat,
  ArrowUpDown,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./style.css";
import {
  categories,
  indexRecipe,
  fromIndex,
  fetchJSON,
  empty,
  findRecipes,
  format,
  startOfWeek,
  norm,
} from "./model";
import { featured } from "./featured";
import { Dialog, Recipes, Detail, Editor, Filters, img } from "./ui";
import { PlanForm, Picker, Planner, List } from "./organize";

const nav = [
  ["Entdecken", Compass],
  ["Weltküche", Globe2],
  ["Favoriten", Heart],
  ["Wochenplan", CalendarDays],
  ["Einkaufsliste", ShoppingCart],
];
function useStored(key) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("rezepti:" + key)) || [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("rezepti:" + key, JSON.stringify(value));
    } catch {
      alert("Dein Browser konnte die Änderungen nicht speichern.");
    }
  }, [key, value]);
  return [value, set];
}
function Header({ page, go, create }) {
  return (
    <header>
      <div className="wrap headerIn">
        <button className="brand" onClick={() => go(0)}>
          <img alt="" src="./chef.svg" />
          Rezepti
        </button>
        <nav>
          {nav.map(([title, Icon], i) => (
            <button
              key={title}
              aria-current={page === i ? "page" : undefined}
              onClick={() => go(i)}
            >
              <Icon />
              {title}
            </button>
          ))}
        </nav>
        <button className="primary create" onClick={create}>
          <Plus />
          Rezept erstellen
        </button>
      </div>
    </header>
  );
}
function SearchBar({ q, query, submit }) {
  return (
    <form
      className="bar"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Search />
      <input
        aria-label="Rezepte suchen"
        value={q}
        placeholder="Rezept oder Zutat suchen …"
        onChange={(e) => query(e.target.value)}
      />
      {q && (
        <button
          type="button"
          className="clear"
          aria-label="Suche löschen"
          onClick={() => query("")}
        >
          <X />
        </button>
      )}
      <button className="primary">Suchen</button>
    </form>
  );
}
function Hero({ all, f, patch, submit, random, open }) {
  return (
    <div className="hero">
      <h1>
        Was kochen wir{" "}
        <em>
          heute?
          <svg
            viewBox="0 0 165 15"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M2 12 Q60 -4 162 7 Q168 10 160 11 Q78 6 5 15 Q0 16 2 12"
              fill="currentColor"
            />
          </svg>
        </em>
      </h1>
      <p>
        Entdecke {all.length > 10000 ? format(all.length) : "über 10.000"}{" "}
        Rezepte aus aller Welt.
      </p>
      <SearchBar
        q={f.query}
        query={(query) => patch({ query })}
        submit={submit}
      />
      <div className="suggestions">
        <button
          className={f.max === 30 ? "active" : ""}
          onClick={() => {
            patch({ max: f.max === 30 ? 0 : 30 });
            submit();
          }}
        >
          <Zap />
          Bis 30 Min.
        </button>
        <button
          className={f.diet === "Vegetarisch" ? "active" : ""}
          onClick={() => {
            patch({ diet: f.diet ? "" : "Vegetarisch" });
            submit();
          }}
        >
          <Leaf />
          Vegetarisch
        </button>
        <button onClick={random}>
          <Shuffle />
          Überrasch mich
        </button>
      </div>
      <button className="heroDish" onClick={() => open(featured[16])}>
        Spaghetti al Pomodoro <ArrowUpRight />
      </button>
    </div>
  );
}
function Categories({ f, patch, submit }) {
  const ref = useRef();
  const [left, setLeft] = useState(false);
  const [end, setEnd] = useState(false);
  const slide = (n) =>
    ref.current.scrollBy({
      left: n * ref.current.clientWidth * 0.78,
      behavior: "smooth",
    });
  return (
    <section className="categories" aria-label="Kategorien">
      {left && (
        <button
          className="circle prev"
          aria-label="Vorige Kategorien"
          onClick={() => slide(-1)}
        >
          <ChevronLeft />
        </button>
      )}
      <div
        className="track"
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          setLeft(el.scrollLeft > 5);
          setEnd(el.scrollWidth - el.scrollLeft - el.clientWidth < 5);
        }}
      >
        {categories.map(([x, id]) => (
          <button
            className={f.category === x ? "selected" : ""}
            key={x}
            onClick={() => {
              patch({ category: f.category === x ? "" : x });
              submit();
            }}
          >
            <img src={img(id)} alt="" />
            {x}
          </button>
        ))}
      </div>
      {!end && (
        <button
          className="circle next"
          aria-label="Weitere Kategorien"
          onClick={() => slide(1)}
        >
          <ChevronRight />
        </button>
      )}
    </section>
  );
}
function World({ kitchens, choose }) {
  const [value, set] = useState("");
  const hot = [
    "Italienische",
    "Mexikanische",
    "Japanische",
    "Indische und pakistanische",
    "Griechische",
    "Französische",
  ].map((x, i) => [x + " Küche", [11, 13, 14, 0, 4, 9][i]]);
  return (
    <>
      <h1>Weltküche</h1>
      <p className="subtitle">
        Entdecke Länder und Regionen durch ihre Rezepte.
      </p>
      <div className="regions">
        {hot.map(([x, id]) => (
          <button key={x} onClick={() => choose(x)}>
            <img src={img(id)} alt="" />
            <span>
              {x.replace(
                "Indische und pakistanische Küche",
                "Indien & Pakistan",
              )}
            </span>
          </button>
        ))}
      </div>
      <div className="bar">
        <Search />
        <input
          type="search"
          placeholder="Küche oder Region suchen"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </div>
      <div className="kitchens">
        {kitchens
          .filter(([x]) => norm(x).includes(norm(value)))
          .map(([x, n]) => (
            <button key={x} onClick={() => choose(x)}>
              {x}
              <span>
                {n}
                <ChevronRight />
              </span>
            </button>
          ))}
      </div>
      {!kitchens.some(([x]) => norm(x).includes(norm(value))) && (
        <p>Keine passende Küche gefunden.</p>
      )}
    </>
  );
}
function App() {
  const [mine, showMine] = useState(false);
  const [page, setPage] = useState(0);
  const [archive, setArchive] = useState([]);
  const [failed, fail] = useState(false);
  const [filters, setFilters] = useState(empty);
  const [sort, setSort] = useState("Empfohlen");
  const [limit, setLimit] = useState(16);
  const [modal, show] = useState(null);
  const [saved, setSaved] = useStored("favorites");
  const [personal, setPersonal] = useStored("recipes");
  const [plan, setPlan] = useStored("plan");
  const [list, setList] = useStored("list");
  const [week, setWeek] = useState(() => startOfWeek(new Date()));
  const [notice, notify] = useState("");
  const timer = useRef();
  const results = useRef();
  function toast(msg) {
    notify(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => notify(""), 2400);
  }
  function load() {
    fail(false);
    fetchJSON("index")
      .then((data) => setArchive(data.map(fromIndex)))
      .catch(() => fail(true));
  }
  useEffect(load, []);
  const all = useMemo(
    () => [
      ...featured.map(indexRecipe),
      ...personal.map(indexRecipe),
      ...archive,
    ],
    [archive, personal],
  );
  const byId = useMemo(() => new Map(all.map((r) => [r.id, r])), [all]);
  const kitchens = useMemo(() => {
    const counts = new Map();
    for (const r of all)
      for (const k of r.kitchens) counts.set(k, (counts.get(k) || 0) + 1);
    return [...counts].sort((a, b) => a[0].localeCompare(b[0], "de"));
  }, [all]);
  useEffect(() => {
    function route() {
      const id = location.hash.match(/^#rezept\/(.+)$/)?.[1];
      if (id && byId.has(id)) show({ type: "detail", item: byId.get(id) });
    }
    route();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, [byId]);
  const source = useMemo(
    () =>
      page === 2
        ? mine
          ? personal.map(indexRecipe)
          : saved.map((id) => byId.get(id)).filter(Boolean)
        : all,
    [all, page, saved, byId, personal, mine],
  );
  const items = useMemo(
    () => findRecipes(source, filters, sort),
    [source, filters, sort],
  );
  const active = Object.entries(filters).filter(([, v]) => v);
  function apply(f) {
    setFilters(f);
    setLimit(16);
  }
  function patch(o) {
    apply({ ...filters, ...o });
  }
  function go(n, f = empty) {
    setPage(n);
    showMine(false);
    apply(f);
    setSort("Empfohlen");
    window.scrollTo(0, 0);
  }
  function submit() {
    requestAnimationFrame(() =>
      results.current?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      }),
    );
  }
  function open(item) {
    show({ type: "detail", item });
  }
  function close() {
    show(null);
    if (location.hash)
      history.replaceState(null, "", location.pathname + location.search);
  }
  function toggle(id) {
    setSaved(
      saved.includes(id) ? saved.filter((x) => x !== id) : [id, ...saved],
    );
  }
  function add(lines) {
    setList([...list, ...lines.map((text) => ({ text, done: false }))]);
    toast(
      lines.length === 1
        ? "Zutat hinzugefügt"
        : lines.length + " Zutaten zur Einkaufsliste hinzugefügt",
    );
  }
  function schedule(day, r, count) {
    setPlan([...plan, { day, id: r.id, count, key: Date.now() }]);
    setWeek(startOfWeek(new Date(day + "T12:00:00")));
    close();
    toast("Im Wochenplan gespeichert");
  }
  function save(r) {
    setPersonal([r, ...personal.filter((x) => x.id !== r.id)]);
    if (!saved.includes(r.id)) toggle(r.id);
    close();
    go(2);
    toast("Rezept gespeichert");
  }
  function remove(r) {
    if (!confirm("Dieses Rezept endgültig löschen?")) return;
    setPersonal(personal.filter((x) => x.id !== r.id));
    setSaved(saved.filter((id) => id !== r.id));
    setPlan(plan.filter((x) => x.id !== r.id));
    close();
  }
  function random() {
    if (items.length) open(items[Math.floor(Math.random() * items.length)]);
    else toast("Keine Rezepte für diese Auswahl");
  }
  const dialog = modal && (
    <Dialog key={modal.type} close={close} wide={modal.type === "detail"}>
      {modal.type === "filters" && (
        <Filters
          filters={filters}
          all={source}
          kitchens={kitchens}
          apply={(f) => {
            apply(f);
            close();
            submit();
          }}
        />
      )}
      {modal.type === "detail" && (
        <Detail
          item={modal.item}
          {...{ saved, toggle, add, remove, toast }}
          plan={(item, count) => show({ type: "plan", item, count })}
          edit={(item) => show({ type: "edit", item })}
        />
      )}
      {modal.type === "edit" && (
        <Editor initial={modal.item} save={save} kitchens={kitchens} />
      )}
      {modal.type === "plan" && <PlanForm {...modal} save={schedule} />}
      {modal.type === "picker" && (
        <Picker all={all} day={modal.day} save={schedule} />
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </Dialog>
  );
  return (
    <>
      <Header {...{ page, go }} create={() => show({ type: "edit" })} />
      <main className={"wrap page" + page}>
        {failed && (
          <div className="error">
            Rezeptarchiv nicht erreichbar.{" "}
            <button onClick={load}>Erneut versuchen</button>
          </div>
        )}
        {page === 0 && (
          <>
            <Hero {...{ all, patch, submit, random, open }} f={filters} />
            <Categories f={filters} {...{ patch, submit }} />
          </>
        )}
        {page === 1 && (
          <World
            kitchens={kitchens}
            choose={(kitchen) => {
              go(0, { ...empty, kitchen });
              submit();
            }}
          />
        )}
        {page === 2 && (
          <>
            <h1>Favoriten</h1>
            <p className="subtitle">
              Deine gespeicherten und selbst erstellten Rezepte.
            </p>
            <div className="choices">
              <button
                className={!mine ? "active" : ""}
                onClick={() => {
                  showMine(false);
                  apply(empty);
                }}
              >
                Gespeichert ({saved.length})
              </button>
              <button
                className={mine ? "active" : ""}
                onClick={() => {
                  showMine(true);
                  apply(empty);
                }}
              >
                Eigene Rezepte ({personal.length})
              </button>
            </div>
            <SearchBar
              q={filters.query}
              query={(query) => patch({ query })}
              submit={submit}
            />
          </>
        )}
        {(page === 0 || page === 2) && (
          <section className="results" ref={results}>
            <div className="titleLine">
              <h2>
                {active.length
                  ? "Suchergebnisse"
                  : page === 2
                    ? "Meine Rezepte"
                    : "Rezepte entdecken"}
              </h2>
              <div className="tools">
                <button
                  className="outline"
                  onClick={() => show({ type: "filters" })}
                >
                  <SlidersHorizontal />
                  Filter
                </button>
                <div className="sort outline">
                  <ArrowUpDown />
                  {sort === "Zeit"
                    ? "Kürzeste Zeit"
                    : sort === "Name"
                      ? "A bis Z"
                      : sort}
                  <ChevronDown />
                  <select
                    aria-label="Sortierung"
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setLimit(16);
                    }}
                  >
                    <option>Empfohlen</option>
                    <option value="Zeit">Kürzeste Zeit</option>
                    <option value="Name">A bis Z</option>
                  </select>
                </div>
              </div>
            </div>
            {!!active.length && (
              <div className="applied">
                <b>{format(items.length)} Treffer</b>
                {active.map(([k, v]) => (
                  <button key={k} onClick={() => patch({ [k]: empty[k] })}>
                    {k === "max" ? "Bis " + v + " Min." : v} <X />
                  </button>
                ))}
                {active.length > 1 && (
                  <button className="textBtn" onClick={() => apply(empty)}>
                    Alle löschen
                  </button>
                )}
              </div>
            )}
            <Recipes
              {...{ items, saved, toggle, open, limit }}
              more={() => setLimit(limit + 24)}
            />
            {!items.length && (
              <div className="empty">
                <ChefHat />
                <h2>
                  {!archive.length && !failed
                    ? "Rezepte werden geladen …"
                    : page === 2 && !saved.length
                      ? "Noch keine Favoriten"
                      : "Keine passenden Rezepte"}
                </h2>
                <p>
                  {page === 2 && !saved.length
                    ? "Tippe auf das Herz eines Rezepts, um es hier zu speichern."
                    : "Versuche eine andere Zutat oder entferne einen Filter."}
                </p>
                <button className="primary" onClick={() => go(0)}>
                  Alle Rezepte entdecken <ArrowRight />
                </button>
              </div>
            )}
          </section>
        )}
        {page === 3 && (
          <Planner
            {...{ week, setWeek, plan, setPlan, byId, open, add, toast }}
            pick={(day) => show({ type: "picker", day })}
          />
        )}
        {page === 4 && <List items={list} set={setList} {...{ add, toast }} />}
      </main>
      <footer className="wrap">
        Rezepti <span>·</span> Rezeptarchiv nach{" "}
        <a href="https://www.kochwiki.org" target="_blank" rel="noreferrer">
          Koch-Wiki
        </a>{" "}
        ·{" "}
        <a
          href="https://creativecommons.org/licenses/by-sa/3.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY-SA 3.0
        </a>
      </footer>
      {dialog ||
        (notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        ))}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () =>
    navigator.serviceWorker
      .register("./sw.js")
      .catch((e) => console.warn("Offline-Speicher nicht verfügbar", e)),
  );
}

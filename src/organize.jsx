import React, { useState } from "react";
import {
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  CalendarDays,
  Share2,
  X,
} from "lucide-react";
import { Thumb } from "./ui";
import {
  addDays,
  dateKey,
  startOfWeek,
  findRecipes,
  empty,
  details,
  scale,
} from "./model";
const date = (d, options) => d.toLocaleDateString("de-DE", options);
export function PlanForm({ item, count, save }) {
  return (
    <form
      className="pad"
      onSubmit={(e) => {
        e.preventDefault();
        save(e.target.date.value, item, count);
      }}
    >
      <h2 id="modal-heading">Rezept einplanen</h2>
      <p>
        {item.title}
        {item.base ? " · " + count + " Portion(en)" : ""}
      </p>
      <label>
        Tag auswählen
        <input
          type="date"
          name="date"
          defaultValue={dateKey(new Date())}
          required
        />
      </label>
      <button className="primary block">
        <CalendarDays /> Zum Wochenplan
      </button>
    </form>
  );
}
export function Picker({ all, day, save }) {
  const [query, set] = useState("");
  const options = findRecipes(all, { ...empty, query });
  return (
    <div className="pad">
      <h2 id="modal-heading">Rezept auswählen</h2>
      <label>
        Suche
        <input
          type="search"
          autoFocus
          placeholder="Titel oder Zutat"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {options.slice(0, 30).map((r) => (
        <button
          className="pick"
          key={r.id}
          onClick={() => save(day, r, r.base || 0)}
        >
          <Thumb r={r} />
          {r.title}
          <Plus />
        </button>
      ))}
      {!options.length && <p>Keine passenden Rezepte.</p>}
    </div>
  );
}
export function Planner({
  week,
  setWeek,
  plan,
  setPlan,
  byId,
  open,
  pick,
  add,
  toast,
}) {
  const [busy, setBusy] = useState(false);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const items = (d) =>
    plan.filter((p) => p.day === dateKey(d) && byId.has(p.id));
  const list = days.flatMap(items);
  async function buy() {
    setBusy(true);
    try {
      const parts = await Promise.all(
        list.map(async (p) => {
          const r = await details(byId.get(p.id));
          return r.ingredients
            .filter((x) => !x.startsWith("@"))
            .map((x) => scale(x, r.base && p.count ? p.count / r.base : 1));
        }),
      );
      add(parts.flat());
    } catch {
      toast("Rezepte konnten nicht geladen werden.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="narrow">
      <div className="titleLine">
        <h1>Wochenplan</h1>
        <button
          className="outline"
          disabled={!list.length || busy}
          onClick={buy}
        >
          <ShoppingCart /> Zutaten zur Einkaufsliste
        </button>
      </div>
      <div className="week">
        <button
          className="circle"
          aria-label="Vorige Woche"
          onClick={() => setWeek(addDays(week, -7))}
        >
          <ChevronLeft />
        </button>
        {date(week, { day: "numeric", month: "short" })} –{" "}
        {date(days[6], { day: "numeric", month: "short", year: "numeric" })}
        <button
          className="circle"
          aria-label="Nächste Woche"
          onClick={() => setWeek(addDays(week, 7))}
        >
          <ChevronRight />
        </button>
      </div>
      {days.map((d) => (
        <div
          key={dateKey(d)}
          className={
            "day " + (dateKey(d) === dateKey(new Date()) ? "today" : "")
          }
        >
          <div>
            <strong>{date(d, { weekday: "long" })}</strong>
            <small>{date(d, { day: "numeric", month: "long" })}</small>
          </div>
          <div>
            {items(d).map((p) => {
              const r = byId.get(p.id);
              return (
                <div className="planned" key={p.key}>
                  <button onClick={() => open(r)}>
                    <Thumb r={r} />
                    <span>
                      {r.title}
                      {p.count > 0 && (
                        <small>
                          {p.count} {p.count === 1 ? "Portion" : "Portionen"}
                        </small>
                      )}
                    </span>
                  </button>
                  <button
                    aria-label="Aus Plan entfernen"
                    onClick={() => setPlan(plan.filter((x) => x.key !== p.key))}
                  >
                    <X />
                  </button>
                </div>
              );
            })}
          </div>
          <button
            className="circle"
            aria-label={"Rezept hinzufügen für " + dateKey(d)}
            onClick={() => pick(dateKey(d))}
          >
            <Plus />
          </button>
        </div>
      ))}
    </div>
  );
}
export function List({ items, set, add, toast }) {
  const remaining = items.filter((i) => !i.done);
  const share = async () => {
    const data = remaining.map((i) => i.text).join("\n");
    try {
      await navigator.clipboard.writeText(data);
      toast("Einkaufsliste kopiert");
    } catch {
      window.prompt("Kopieren", data);
    }
  };
  return (
    <div className="narrow">
      <div className="titleLine">
        <h1>Einkaufsliste</h1>
        <button
          className="outline"
          disabled={!remaining.length}
          onClick={share}
        >
          <Share2 /> Kopieren
        </button>
      </div>
      <form
        className="bar"
        onSubmit={(e) => {
          e.preventDefault();
          const field = e.target.item;
          if (field.value.trim()) {
            add([field.value.trim()]);
            field.value = "";
          }
        }}
      >
        <input
          name="item"
          aria-label="Zutat"
          placeholder="Zutat hinzufügen …"
          required
        />
        <button className="primary">
          <Plus /> Hinzufügen
        </button>
      </form>
      {!items.length ? (
        <div className="empty">
          <ShoppingCart />
          <h2>Deine Liste ist noch leer</h2>
          <p>Übernimm Zutaten aus einem Rezept oder deinem Wochenplan.</p>
        </div>
      ) : (
        <>
          <div className="titleLine">
            <strong>{remaining.length} offen</strong>
            {items.length > remaining.length && (
              <button className="textBtn" onClick={() => set(remaining)}>
                Erledigte entfernen
              </button>
            )}
          </div>
          {items.map((item, i) => (
            <div key={i} className="grocery">
              <label className="check">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() =>
                    set(
                      items.map((x, j) =>
                        i === j ? { ...x, done: !x.done } : x,
                      ),
                    )
                  }
                />
                <span>{item.text}</span>
              </label>
              <button
                aria-label="Eintrag entfernen"
                onClick={() => set(items.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

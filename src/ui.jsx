import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Heart,
  Clock3,
  ChartNoAxesColumn,
  ChefHat,
  Salad,
  Beef,
  Fish,
  IceCreamBowl,
  Soup,
  Croissant,
  Wine,
  Leaf,
  Pizza,
  CookingPot,
  Wheat,
  Sun,
  ArrowRight,
  Plus,
  Minus,
  Check,
  ShoppingCart,
  CalendarDays,
  Share2,
  Printer,
  Trash2,
  Pencil,
} from "lucide-react";
import {
  format,
  categories,
  time,
  scale,
  details,
  findRecipes,
  empty,
} from "./model";
export const img = (id) => "./images/" + id + ".webp";
export function Dialog({ children, close, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const node = ref.current;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-labelledby="modal-heading"
    >
      <div className="dialogBody">
        <button className="circle close" aria-label="Schließen" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function Fav({ r, saved, toggle }) {
  const active = saved.includes(r.id);
  return (
    <button
      className={"circle fav " + (active ? "loved" : "")}
      aria-label={active ? "Aus Favoriten entfernen" : "Als Favorit speichern"}
      aria-pressed={active}
      onClick={() => toggle(r.id)}
    >
      <Heart fill={active ? "currentColor" : "none"} />
    </button>
  );
}
const icons = {
  Salate: Salad,
  Suppen: Soup,
  Fleisch: Beef,
  Fisch: Fish,
  Desserts: IceCreamBowl,
  Backen: Croissant,
  Getränke: Wine,
  Vegetarisch: Leaf,
  Pizza,
  Pasta: Wheat,
  Frühstück: Sun,
};
export function Thumb({ r }) {
  const Icon = icons[r.tags[0]] || CookingPot;
  return r.photo != null ? (
    <img className={"thumb p" + r.photo} alt="" src={img(r.photo)} />
  ) : (
    <span className={"thumb tint" + (Number(r.id.slice(-2)) % 5 || 0)}>
      <Icon />
    </span>
  );
}
export function Meta({ r }) {
  return (
    <span className="meta">
      {r.minutes > 0 && (
        <>
          <Clock3 />
          {time(r.minutes)}
          <b>·</b>
        </>
      )}
      <ChartNoAxesColumn />
      {r.level}
      {(r.kitchens[0] || r.tags[0]) && (
        <span className="country">
          <b>·</b>
          {r.kitchens[0]
            ?.replace(/[- ]Küche$/, "")
            .replace("Indische und pakistanische", "Indische")
            .replace(/e$/, "") || r.tags[0]}
        </span>
      )}
    </span>
  );
}
export function Recipes({ items, open, saved, toggle, limit, more }) {
  const shown = items.slice(0, limit);
  return (
    <>
      <div className="cards">
        {shown.map((r) => (
          <article
            key={r.id}
            className={r.photo != null ? "card" : "rowRecipe"}
          >
            <button className="openRecipe" onClick={() => open(r)}>
              <Thumb r={r} />
              <span className="summary">
                <strong>{r.title}</strong>
                {r.photo == null && (
                  <span className="preview">
                    {r.preview ?? r.ingredients?.join(" · ")}
                  </span>
                )}
                <Meta r={r} />
              </span>
            </button>
            <Fav {...{ r, saved, toggle }} />
          </article>
        ))}
      </div>
      {limit < items.length && (
        <div className="more">
          <button className="outline" onClick={more}>
            Mehr anzeigen <Plus />
          </button>
          <small>
            {format(shown.length)} von {format(items.length)} Rezepten
          </small>
        </div>
      )}
    </>
  );
}
export function Filters({ filters, apply, all, kitchens }) {
  const [f, set] = useState(filters);
  const patch = (o) => set({ ...f, ...o });
  function options(key, list) {
    return (
      <div className="choices">
        {list.map(([val, name]) => (
          <button
            key={val}
            className={f[key] === val ? "active" : ""}
            onClick={() => patch({ [key]: f[key] === val ? empty[key] : val })}
          >
            {name || val}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="pad">
      <h2 id="modal-heading">Rezepte filtern</h2>
      <h3>Zeit</h3>
      {options("max", [
        [15, "Bis 15 Min."],
        [30, "Bis 30 Min."],
        [60, "Bis 60 Min."],
      ])}
      <h3>Schwierigkeit</h3>
      {options("level", [["Einfach"], ["Mittel"], ["Schwer"]])}
      <h3>Ernährung</h3>
      {options("diet", [["Vegetarisch"], ["Vegan"]])}
      <label>
        Kategorie
        <select
          value={f.category}
          onChange={(e) => patch({ category: e.target.value })}
        >
          <option value="">Alle Kategorien</option>
          {categories.map(([x]) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Weltküche
        <select
          value={f.kitchen}
          onChange={(e) => patch({ kitchen: e.target.value })}
        >
          <option value="">Alle Küchen</option>
          {kitchens.map(([x]) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <small>
        Ernährungsangaben stammen aus den Rezeptkategorien. Bitte prüfe die
        Zutaten.
      </small>
      <div className="actions">
        <button className="textBtn" onClick={() => set(empty)}>
          Zurücksetzen
        </button>
        <button className="primary" onClick={() => apply(f)}>
          {format(findRecipes(all, f).length)} Treffer anzeigen
        </button>
      </div>
    </div>
  );
}
export function Editor({ initial, save, kitchens }) {
  function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    const list = (s) =>
      s
        .split("\n")
        .map((l) => l.trim().replace(/^@+/, ""))
        .filter(Boolean);
    if (
      !values.title.trim() ||
      !list(values.ingredients).length ||
      !list(values.steps).length
    ) {
      alert("Bitte fülle Rezeptname, Zutaten und Zubereitung aus.");
      return;
    }
    save({
      id: initial?.id || "u" + Date.now(),
      title: values.title.trim(),
      minutes: +values.minutes,
      base: +values.base,
      ingredients: list(values.ingredients),
      steps: list(values.steps),
      level: values.level,
      kitchens: values.kitchen ? [values.kitchen] : [],
      tags: [values.category],
    });
  }
  return (
    <form className="pad" onSubmit={submit}>
      <h2 id="modal-heading">Rezept {initial ? "bearbeiten" : "erstellen"}</h2>
      <label>
        Rezeptname
        <input
          name="title"
          required
          pattern=".*\S.*"
          maxLength="120"
          defaultValue={initial?.title}
          placeholder="z. B. Omas Apfelkuchen"
        />
      </label>
      <div className="pair">
        <label>
          Dauer in Minuten
          <input
            type="number"
            min="1"
            required
            name="minutes"
            defaultValue={initial?.minutes || 30}
          />
        </label>
        <label>
          Portionen
          <input
            type="number"
            min="1"
            max="100"
            required
            name="base"
            defaultValue={initial?.base || 2}
          />
        </label>
      </div>
      <div className="pair">
        <label>
          Kategorie
          <select name="category" defaultValue={initial?.tags[0]}>
            {categories.map(([x]) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Schwierigkeit
          <select name="level" defaultValue={initial?.level}>
            <option>Einfach</option>
            <option>Mittel</option>
            <option>Schwer</option>
          </select>
        </label>
      </div>
      <label>
        Weltküche
        <select name="kitchen" defaultValue={initial?.kitchens[0]}>
          <option value="">Keine Angabe</option>
          {kitchens.map(([x]) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Zutaten
        <textarea
          rows="4"
          name="ingredients"
          placeholder={"Eine Zutat pro Zeile, z. B.\n250 g Mehl\n2 Eier"}
          defaultValue={initial?.ingredients.join("\n")}
          required
        />
      </label>
      <label>
        Zubereitung
        <textarea
          rows="5"
          name="steps"
          placeholder="Ein Schritt pro Zeile"
          defaultValue={initial?.steps.join("\n")}
          required
        />
      </label>
      <small>
        Dein Rezept wird auf diesem Gerät unter Favoriten gespeichert.
      </small>
      <button className="primary block">
        Rezept speichern <Check />
      </button>
    </form>
  );
}
export function Detail({
  item,
  saved,
  toggle,
  add,
  plan,
  edit,
  remove,
  toast,
}) {
  const [r, set] = useState(item);
  const [error, setError] = useState(false);
  const [count, change] = useState(item.base || 1);
  const [cook, step] = useState(-1);
  function load() {
    setError(false);
    details(item)
      .then((d) => {
        set(d);
        change(d.base || 1);
      })
      .catch(() => setError(true));
  }
  useEffect(load, []);
  if (error)
    return (
      <div className="pad">
        <p>Rezept konnte nicht geladen werden.</p>
        <button className="primary" onClick={load}>
          Erneut versuchen
        </button>
      </div>
    );
  if (!r.ingredients) return <div className="pad">Rezept wird geladen …</div>;
  const own = r.id.startsWith("u");
  const ingredients = r.ingredients.map((x) => scale(x, count / (r.base || 1)));
  const instructions = r.steps.filter((x) => !x.startsWith("@"));
  const shopping = ingredients.filter((x) => !x.startsWith("@"));
  const link = "https://www.kochwiki.org/w/index.php?oldid=" + r.id;
  const copy = async () => {
    const data = own
      ? [r.title, ...ingredients, ...instructions].join("\n")
      : new URL("#rezept/" + r.id, location.href).href;
    try {
      await navigator.clipboard.writeText(data);
      toast(own ? "Rezept kopiert" : "Rezeptlink kopiert");
    } catch {
      window.prompt("Kopieren", data);
    }
  };
  if (cook >= 0)
    return (
      <div className="pad cooking">
        <h2 id="modal-heading">{r.title}</h2>
        <p>
          Schritt {cook + 1} von {instructions.length}
        </p>
        <progress value={cook + 1} max={instructions.length} />
        <h3>{instructions[cook]}</h3>
        <div className="actions">
          <button
            className="outline"
            disabled={!cook}
            onClick={() => step(cook - 1)}
          >
            Zurück
          </button>
          <button
            className="primary"
            onClick={() =>
              step(cook === instructions.length - 1 ? -1 : cook + 1)
            }
          >
            {cook === instructions.length - 1 ? "Fertig" : "Weiter"}{" "}
            <ArrowRight />
          </button>
        </div>
        <details>
          <summary>Zutaten</summary>
          {shopping.map((x, i) => (
            <p key={i}>{x}</p>
          ))}
        </details>
        <button className="textBtn" onClick={() => step(-1)}>
          Kochmodus beenden
        </button>
      </div>
    );
  let n = 0;
  return (
    <div className="detail">
      {r.photo != null && <Thumb r={r} />}
      <div className="pad">
        <h2 id="modal-heading">{r.title}</h2>
        <Meta r={r} />
        {r.duration && <p className="duration">{r.duration}</p>}
        <div className="toolbar">
          <Fav {...{ r, saved, toggle }} />
          <button className="outline" onClick={() => plan(r, count)}>
            <CalendarDays /> Einplanen
          </button>
          <button className="circle" aria-label="Teilen" onClick={copy}>
            <Share2 />
          </button>
          <button
            className="circle"
            onClick={() => window.print()}
            aria-label="Drucken"
          >
            <Printer />
          </button>
          {own && (
            <>
              <button
                className="circle"
                aria-label="Bearbeiten"
                onClick={() => edit(r)}
              >
                <Pencil />
              </button>
              <button
                className="circle"
                aria-label="Löschen"
                onClick={() => remove(r)}
              >
                <Trash2 />
              </button>
            </>
          )}
        </div>
        <div className="titleLine">
          <h3>Zutaten</h3>
          {r.base ? (
            <div className="stepper">
              <button
                aria-label="Weniger"
                disabled={count <= 1}
                onClick={() => change(count - 1)}
              >
                <Minus />
              </button>
              {count} {count === 1 ? "Portion" : "Portionen"}
              <button aria-label="Mehr" onClick={() => change(count + 1)}>
                <Plus />
              </button>
            </div>
          ) : (
            <span>{r.amount}</span>
          )}
        </div>
        {count !== r.base && r.base > 0 && (
          <small>
            Die erste Mengenangabe je Zutat wird umgerechnet. Mengen im Text
            beziehen sich auf {r.base} Portion(en).
          </small>
        )}
        {ingredients.map((x, i) =>
          x.startsWith("@") ? (
            <h4 key={i}>{x.slice(1)}</h4>
          ) : (
            <label key={i} className="check">
              <input type="checkbox" />
              <span>{x}</span>
            </label>
          ),
        )}
        <button className="outline block" onClick={() => add(shopping)}>
          <ShoppingCart /> Auf die Einkaufsliste
        </button>
        <h3>Zubereitung</h3>
        {r.warning && <p>{r.warning}</p>}
        {r.steps.map((x, i) =>
          x.startsWith("@") ? (
            <h4 key={i}>{x.slice(1)}</h4>
          ) : (
            <div className="instruction" key={i}>
              <b>{++n}</b>
              {x}
            </div>
          ),
        )}
        {r.chunk != null && (
          <small>
            Gekürzt und formatiert nach{" "}
            <a href={link} target="_blank" rel="noreferrer">
              {r.title}
            </a>{" "}
            von den{" "}
            <a
              href={
                "https://www.kochwiki.org/w/index.php?title=" +
                encodeURIComponent(r.title) +
                "&action=history"
              }
              target="_blank"
              rel="noreferrer"
            >
              Koch-Wiki-Autoren
            </a>{" "}
            ·{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 3.0
            </a>
          </small>
        )}
        <div className="cookBar">
          <button
            className="primary block"
            onClick={() => {
              step(0);
              document.querySelector("dialog").scrollTop = 0;
            }}
          >
            <ChefHat /> Kochmodus starten
          </button>
        </div>
      </div>
    </div>
  );
}

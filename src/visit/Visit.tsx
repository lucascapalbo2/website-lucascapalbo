import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Globe2, MoveHorizontal, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { contact } from "./contact";
import { door, pieces, type Locale, type Piece } from "./pieces";

const reduced = "(prefers-reduced-motion: reduce)";
const ease = "cubic-bezier(0.23, 1, 0.32, 1)";

function ObjectView({ id, name }: { id: string; name: string }) {
  const { t } = useTranslation();
  return (
    <div className="art">
      <button className="model" data-model={id} disabled aria-label={t("visit.rotate", { name })}>
        <img
          alt=""
          src={`/objects/${id}.webp`}
          width="1080"
          height="1080"
          loading={id === "top" ? "eager" : "lazy"}
          fetchPriority={id === "top" ? "high" : "auto"}
        />
        <span className="hint">
          <MoveHorizontal size={17} />
          {t("visit.spin")}
        </span>
      </button>
    </div>
  );
}

function Chapter({ piece, locale }: { piece: Piece; locale: Locale }) {
  const { t } = useTranslation();
  const copy = piece[locale];
  const modal = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const title = `${piece.id}-title`;

  function toggle(open: boolean, pointer: boolean) {
    const panel = modal.current!;
    const button = trigger.current!;
    if (open) {
      panel.showModal();
      panel.scrollTop = 0;
    }
    const style = getComputedStyle(panel);
    const from = open
      ? { opacity: 0, transform: "scale(.97)" }
      : { opacity: style.opacity, transform: style.transform };
    panel.getAnimations().forEach((animation) => animation.cancel());
    const finish = () => {
      if (open) return;
      panel.close();
      button.focus({ preventScroll: true });
    };
    if (!pointer || matchMedia(reduced).matches) {
      finish();
      return;
    }
    const rect = button.getBoundingClientRect();
    const bounds = panel.getBoundingClientRect();
    panel.style.transformOrigin = `${rect.x + rect.width / 2 - bounds.x}px ${rect.y + rect.height / 2 - bounds.y}px`;
    const to = open ? { opacity: 1, transform: "none" } : { opacity: 0, transform: "scale(.97)" };
    panel.animate([from, to], { duration: open ? 200 : 150, easing: ease }).onfinish = finish;
  }

  return (
    <article id={piece.id} className="sheet chapter" aria-labelledby={title}>
      <div className="wrap spread">
        <div className="chapter-copy">
          <span className="kicker">{piece.label[locale]}</span>
          <h2 id={title}>{copy.title}</h2>
          <p className="opening">{copy.opening}</p>
          {copy.body.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <button
            className="press details"
            ref={trigger}
            aria-haspopup="dialog"
            onClick={(event) => toggle(true, event.detail > 0)}
          >
            {copy.action}
            <Plus size={19} />
          </button>
        </div>
        <ObjectView id={piece.id} name={piece.label[locale]} />
      </div>
      <dialog
        ref={modal}
        aria-labelledby={`${piece.id}-detail`}
        onCancel={(event) => {
          event.preventDefault();
          toggle(false, false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) toggle(false, event.detail > 0);
        }}
      >
        <div className="panel">
          <div className="flex items-center justify-between gap-3">
            <h3 id={`${piece.id}-detail`}>{piece.label[locale]}</h3>
            <button
              className="press round"
              aria-label={t("common.close")}
              onClick={(event) => toggle(false, event.detail > 0)}
            >
              <X size={22} />
            </button>
          </div>
          <p>{copy.inspect.does}</p>
          <h4>{t("visit.serves")}</h4>
          <p>{copy.inspect.serves}</p>
          <h4>{t("visit.parts")}</h4>
          <ul>
            {copy.inspect.parts.map((part) => (
              <li key={part}>{part}</li>
            ))}
          </ul>
        </div>
      </dialog>
    </article>
  );
}

function jump(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const id = event.currentTarget.hash.slice(1);
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  const hash = id === "top" ? "" : `#${id}`;
  if (location.hash !== hash) history.pushState(null, "", location.pathname + location.search + hash);
  const animate =
    event.detail > 0 && !matchMedia(reduced).matches && CSS.supports("animation-timeline: view()");
  target.scrollIntoView({ behavior: animate ? "smooth" : "instant" });
}

export function Visit() {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === "en" ? "en" : "pt";
  const [current, setCurrent] = useState(() => location.hash.slice(1) || "top");
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = main.current!;
    const motion = matchMedia(reduced);
    let dispose: (() => void) | undefined;
    let cancelled = false;
    async function load() {
      dispose?.();
      dispose = undefined;
      if (motion.matches || !window.WebGL2RenderingContext) return;
      try {
        const { mountStudio } = await import("./studio");
        if (!cancelled && !motion.matches && !dispose) dispose = mountStudio(root);
      } catch {
        // Keep the WebP renders if the 3D chunk or GPU is unavailable.
      }
    }
    void load();
    motion.addEventListener("change", load);
    return () => {
      cancelled = true;
      motion.removeEventListener("change", load);
      dispose?.();
    };
  }, []);

  useLayoutEffect(() => {
    document.documentElement.lang = locale === "pt" ? "pt-BR" : "en";
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", t("manifest.description"));
  }, [locale, t]);

  useLayoutEffect(() => {
    const root = main.current!;
    const sheets = [...root.querySelectorAll<HTMLElement>(".sheet")];
    const bar = document.querySelector("header")!;
    const reveal = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          target.classList.add("seen");
          reveal.unobserve(target);
        }
      }
    });
    for (const target of root.querySelectorAll(".sheet, .art")) reveal.observe(target);

    function restore() {
      const id = location.hash.slice(1) || "top";
      document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    }
    let timer = 0;
    let frame = 0;
    function sync() {
      frame = 0;
      const line = bar.offsetHeight + (innerHeight - bar.offsetHeight) * 0.45;
      let id = "top";
      for (const sheet of sheets) {
        if (sheet.getBoundingClientRect().top <= line) id = sheet.id;
      }
      setCurrent(id);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const hash = id === "top" ? "" : `#${id}`;
        if (location.hash !== hash)
          history.replaceState(null, "", location.pathname + location.search + hash);
      }, 150);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync);
    }
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const start = location.hash;
    let initial = true;
    restore();
    void document.fonts.ready.then(() => {
      if (initial && start && location.hash === start) restore();
    });
    const sizes = new ResizeObserver(schedule);
    sizes.observe(root);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("popstate", restore);
    return () => {
      initial = false;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      reveal.disconnect();
      sizes.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("popstate", restore);
      history.scrollRestoration = previous;
    };
  }, []);

  function changeLanguage(next: Locale) {
    if (next === locale) return;
    const sheet = document.getElementById(current);
    const top = sheet?.getBoundingClientRect().top;
    void i18n.changeLanguage(next);
    if (sheet && top !== undefined)
      requestAnimationFrame(() => {
        window.scrollBy(0, sheet.getBoundingClientRect().top - top);
      });
  }

  return (
    <>
      <header className="bar">
        <div className="wrap bar-inner">
          <a
            className="press wordmark"
            href="#top"
            aria-current={current === "top" ? "location" : undefined}
            onClick={jump}
          >
            <img src="/favicon/favicon.svg" width="32" height="32" alt="" />
            {door.name}
          </a>
          <nav aria-label={t("visit.work")}>
            {pieces.map((piece) => (
              <a
                key={piece.id}
                className="press"
                href={`#${piece.id}`}
                onClick={jump}
                aria-current={current === piece.id ? "location" : undefined}
              >
                {piece.label[locale]}
              </a>
            ))}
          </nav>
          <div className="bar-end">
            <div className="lang" role="group" aria-label={t("common.preferences.language")}>
              {(["pt", "en"] as const).map((lang) => (
                <button
                  key={lang}
                  className="press uppercase"
                  lang={lang}
                  aria-pressed={locale === lang}
                  onClick={() => changeLanguage(lang)}
                >
                  {lang}
                </button>
              ))}
            </div>
            <a className="press contact" href={`mailto:${contact.email}`}>
              {t("visit.contact")}
              <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
      </header>
      <main ref={main}>
        <section id="top" className="sheet door" aria-labelledby="name">
          <div className="wrap spread">
            <div className="intro">
              <h1 id="name">
                {door.name.split(" ")[0]}
                <span className="star" aria-hidden="true" />{" "}
                <span className="block">{door.name.split(" ")[1]}</span>
              </h1>
              <p>{door[locale]}</p>
              <div className="social">
                <a className="press" href={`mailto:${contact.email}`}>
                  {contact.email}
                  <ArrowUpRight size={17} />
                </a>
                <a className="press" href={contact.linkedin} target="_blank" rel="noopener noreferrer">
                  {t("visit.linkedin")}
                  <ArrowUpRight size={17} />
                </a>
              </div>
            </div>
            <ObjectView id="top" name={door.name} />
          </div>
          <div className="wrap edge">
            <a href={`#${pieces[0].id}`} className="press" onClick={jump}>
              <span className="round">
                <ArrowDown size={19} />
              </span>
              {t("visit.projects")}
            </a>
            <span className="location">
              <Globe2 size={17} />
              {t("visit.location")}
            </span>
          </div>
        </section>
        {pieces.map((piece) => (
          <Chapter key={piece.id} piece={piece} locale={locale} />
        ))}
        <footer className="wrap edge">
          <a href="#top" className="press" onClick={jump}>
            <span className="round">
              <ArrowUp size={19} />
            </span>
            {t("visit.back")}
          </a>
          <a className="press" href={`mailto:${contact.email}`}>
            {t("visit.contact")}
            <ArrowUpRight size={17} />
          </a>
        </footer>
      </main>
    </>
  );
}

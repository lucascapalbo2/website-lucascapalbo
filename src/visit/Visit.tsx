import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Check, Copy, PenLine, Plus, Pointer, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { addresses } from "./address";
import { contact } from "./contact";
import { closing, door, pieces, type Locale, type Piece } from "./pieces";
import type { Stage } from "./stage";

const reduced = "(prefers-reduced-motion: reduce)";
const ease = "cubic-bezier(0.23, 1, 0.32, 1)";

/** What is being read: a sheet, and how far into it. It outlives a resize, a reload and Back. */
type Place = { id: string; ratio: number };

type Show = "loading" | "live" | "still";

function ObjectView({ id, label, show, children }: { id: string; label?: string; show: Show; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="art">
      <div
        className="model"
        data-model={id}
        data-live={show === "live" || undefined}
        role="img"
        aria-label={label}
        aria-hidden={!label}
      >
        <picture>
          {id === "top" && show !== "still" && (
            // The computer sleeps until the 3D wakes it up.
            <source media="screen and (prefers-reduced-motion: no-preference)" srcSet="/objects/top-off.webp" />
          )}
          <img
            alt=""
            src={`/objects/${id}.webp`}
            width="1200"
            height="1200"
            loading={id === "top" ? "eager" : "lazy"}
            fetchPriority={id === "top" ? "high" : "auto"}
            // A new project can go live before its object has a picture.
            onError={(event) => (event.currentTarget.hidden = true)}
          />
        </picture>
      </div>
      {label && (
        <button className="hint" hidden={show !== "live"}>
          <Pointer size={17} />
          {t("visit.play")}
          <span className="sr-only">: {label}</span>
        </button>
      )}
      {children}
    </div>
  );
}

function Chapter({
  piece,
  locale,
  show,
  onInspect,
}: {
  piece: Piece;
  locale: Locale;
  show: Show;
  onInspect: (id: string | null) => void;
}) {
  const { t } = useTranslation();
  const copy = piece[locale];
  const modal = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const outside = useRef(false);
  const title = `${piece.id}-title`;

  function toggle(open: boolean, pointer: boolean) {
    const panel = modal.current!;
    const button = trigger.current!;
    if (open) {
      panel.showModal();
      panel.scrollTop = 0;
    }
    onInspect(open ? piece.id : null);
    const running = panel.getAnimations().length > 0;
    const shown = getComputedStyle(panel).clipPath;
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
    // The panel unfolds from the button's own outline and folds back into it.
    const from = button.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const folded = `inset(${from.top - box.top}px ${box.right - from.right}px ${box.bottom - from.bottom}px ${from.left - box.left}px round 2rem)`;
    const whole = "inset(0px 0px 0px 0px round 2rem)";
    const timing = { duration: open ? 280 : 200, easing: ease };
    panel.animate([{ clipPath: running ? shown : open ? folded : whole }, { clipPath: open ? whole : folded }], timing).onfinish = finish;
    panel.animate([{ opacity: open ? 0 : 1 }, { opacity: open ? 1 : 0 }], { ...timing, pseudoElement: "::backdrop" });
  }

  return (
    <article
      id={piece.id}
      className="sheet chapter"
      aria-labelledby={title}
      onKeyDown={(event) => {
        // A held Enter would open and close the panel over and over.
        if (event.repeat && event.key === "Enter") event.preventDefault();
      }}
    >
      <div className="wrap spread">
        <div className="chapter-copy">
          <span className="kicker" aria-hidden>
            {piece.label[locale]}
          </span>
          <h2 id={title}>
            <span className="sr-only">{piece.label[locale]}: </span>
            {copy.title}
          </h2>
          <p className="opening">{copy.opening}</p>
          {copy.body.map((text, index) => (
            <p key={index}>{text}</p>
          ))}
          <div className="actions">
            <button
              className="press details"
              ref={trigger}
              aria-haspopup="dialog"
              onClick={(event) => toggle(true, event.detail > 0)}
            >
              {copy.action}
              <Plus size={19} />
            </button>
            {piece.store && (
              <a className="press" href={piece.store} target="_blank" rel="noopener noreferrer">
                {t("visit.store")}
                <span className="sr-only">{t("visit.newTab")}</span>
                <ArrowUpRight size={17} />
              </a>
            )}
          </div>
        </div>
        <ObjectView id={piece.id} label={t(`visit.objects.${piece.id}`)} show={show} />
      </div>
      <dialog
        ref={modal}
        aria-labelledby={`${piece.id}-detail`}
        onClose={() => onInspect(null)}
        onCancel={(event) => {
          event.preventDefault();
          toggle(false, false);
        }}
        onPointerDown={(event) => {
          outside.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          // The second click of a double-click lands here before the panel has covered the pointer.
          if (outside.current && event.target === event.currentTarget && event.detail < 2) toggle(false, event.detail > 0);
        }}
      >
        <div className="panel">
          <div className="flex items-center justify-between gap-3">
            <h3 id={`${piece.id}-detail`}>{piece.label[locale]}</h3>
            <button
              className="press round"
              aria-label={t("visit.close")}
              onClick={(event) => toggle(false, event.detail > 0)}
            >
              <X size={22} />
            </button>
          </div>
          <p className="does">{copy.inspect.does}</p>
          <h4>{t(piece.id === "antes" ? "visit.served" : "visit.serves")}</h4>
          <p>{copy.inspect.serves}</p>
          <h4>{t(piece.id === "antes" ? "visit.done" : "visit.parts")}</h4>
          <ol>
            {copy.inspect.parts.map((part) => (
              <li key={part}>{part}</li>
            ))}
          </ol>
        </div>
      </dialog>
    </article>
  );
}

function Closing({
  locale,
  show,
  onWrite,
  onJump,
}: {
  locale: Locale;
  show: Show;
  onWrite: (text: string, writing: boolean) => void;
  onJump: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState<"mail" | "draft">();
  const [draft, setDraft] = useState("");
  const mail = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(undefined), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <footer id="contato" className="sheet closing" aria-labelledby="contato-title">
      <div className="wrap spread">
        <div className="intro">
          <h2 id="contato-title">{closing[locale].title}</h2>
          <p>{closing[locale].opening}</p>
        </div>
        <ObjectView id="contato" show={show}>
          <span className="hint" aria-hidden>
            <PenLine size={17} />
            {t("visit.write")}
          </span>
          {/* What is written here shows on the computer and goes into the email. The page itself sends nothing. */}
          <textarea
            className="draft"
            aria-label={t("visit.draft")}
            value={draft}
            maxLength={1200}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="send"
            onChange={(event) => {
              setDraft(event.target.value);
              onWrite(event.target.value, true);
            }}
            onFocus={() => onWrite(draft, true)}
            onBlur={() => onWrite(draft, false)}
            onKeyDown={(event) => {
              if (event.key === "Escape") event.currentTarget.blur();
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (draft.trim() && !event.repeat) mail.current!.click();
            }}
          />
        </ObjectView>
      </div>
      <div className="wrap">
        <div className="reach">
          <a
            className="press mail"
            data-socket
            ref={mail}
            href={`mailto:${contact.email}${draft.trim() && `?body=${encodeURIComponent(draft.replace(/\n/g, "\r\n"))}`}`}
          >
            {contact.email}
          </a>
        </div>
        <div className="edge">
          <div className="social">
            {(["mail", "draft"] as const).map(
              (what) =>
                // Whoever has no email app can still take their words with them.
                (what === "mail" || draft.trim()) && (
                  <button
                    key={what}
                    className="press"
                    onClick={() =>
                      void navigator.clipboard.writeText(what === "mail" ? contact.email : draft).then(() => setCopied(what))
                    }
                  >
                    {copied === what ? <Check size={17} /> : <Copy size={17} />}
                    <span aria-live="polite">
                      {t(copied === what ? "visit.copied" : what === "mail" ? "visit.copy" : "visit.copyDraft")}
                    </span>
                  </button>
                ),
            )}
            <a className="press" href={contact.linkedin} target="_blank" rel="noopener noreferrer">
              {t("visit.linkedin")}
              <span className="sr-only">{t("visit.newTab")}</span>
              <ArrowUpRight size={17} />
            </a>
          </div>
          <a href="#top" className="press" onClick={onJump}>
            <span className="round">
              <ArrowUp size={19} />
            </span>
            <span className="back">{t("visit.back")}</span>
          </a>
        </div>
      </div>
    </footer>
  );
}

const clocks: Record<Locale, Intl.DateTimeFormatOptions> = {
  pt: { hour: "2-digit", minute: "2-digit" },
  en: { hour: "numeric", minute: "2-digit" },
};

/** Where he is and, once the page is awake, what time it is there. */
function Here({ locale }: { locale: Locale }) {
  const { t } = useTranslation();
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      clearTimeout(timer);
      setNow(new Date());
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000));
    };
    tick();
    // A phone that was asleep comes back with an old time.
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const time = now?.toLocaleTimeString(locale === "pt" ? "pt-BR" : "en-US", { ...clocks[locale], timeZone: "America/Sao_Paulo" });
  return <span className="location">{time ? t("visit.now", { time }) : t("visit.location")}</span>;
}

/** The next Tab starts from where the page went, not from the link that was pressed. */
function land(sheet: Element) {
  const heading = document.getElementById(sheet.getAttribute("aria-labelledby")!)!;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

export function Visit() {
  const { t, i18n } = useTranslation();
  const locale: Locale = i18n.language === "en" ? "en" : "pt";
  const [current, setCurrent] = useState("top");
  const [under, setUnder] = useState("top");
  const [show, setShow] = useState<Show>("loading");
  const sheets = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage>(undefined);
  const settle = useRef(() => {});
  const draft = useRef<[text: string, writing: boolean]>(["", false]);
  const inspect = (id: string | null) => stage.current?.open(id);

  useEffect(() => {
    const root = sheets.current!;
    const motion = matchMedia(reduced);
    let cancelled = false;
    let losses = 0;
    function unload() {
      stage.current?.dispose();
      stage.current = undefined;
    }
    function recover() {
      unload();
      setShow("loading");
      // A phone drops the graphics context of a page in the background. Take it back when the page is in view again.
      if (++losses > 3) setShow("still");
      else if (document.hidden) document.addEventListener("visibilitychange", load, { once: true });
      else void load();
    }
    async function load() {
      unload();
      if (motion.matches || !window.WebGL2RenderingContext) return setShow("still");
      try {
        const [{ mountStage }] = await Promise.all([import("./stage"), document.fonts.ready]);
        if (cancelled || motion.matches || stage.current) return;
        stage.current = mountStage(root, recover);
      } catch {
        // Without the 3D chunk or a graphics card the still images stay.
      }
      setShow(stage.current ? "live" : "still");
    }
    void load();
    motion.addEventListener("change", load);
    return () => {
      cancelled = true;
      motion.removeEventListener("change", load);
      document.removeEventListener("visibilitychange", load);
      unload();
    };
  }, []);

  useEffect(() => {
    stage.current?.speak(locale);
    stage.current?.write(...draft.current);
  }, [locale, show]);

  useLayoutEffect(() => {
    document.documentElement.lang = locale === "pt" ? "pt-BR" : "en";
    document.title = t("visit.title");
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", t("manifest.description"));
  }, [locale, t]);

  // The browser's own bar and the space of a hidden scrollbar take the colour of the sheet too.
  useLayoutEffect(() => {
    const stock = getComputedStyle(document.querySelector("header")!).getPropertyValue("--stock");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", stock);
    document.documentElement.style.backgroundColor = stock;
  }, [under]);

  useLayoutEffect(() => {
    const root = sheets.current!;
    const all = [...root.querySelectorAll<HTMLElement>(".sheet")];
    const bar = document.querySelector("header")!;
    let place: Place = { id: "top", ratio: 0 };
    let id = "top";
    let tall = 0;
    let timer = 0;
    let frame = 0;
    /** Where the top of a sheet sits when it is at rest. */
    const rest = (sheet: Element) => bar.offsetHeight + parseFloat(getComputedStyle(sheet).scrollMarginTop);
    function hold() {
      const sheet = document.getElementById(place.id)!;
      const { top, height } = sheet.getBoundingClientRect();
      window.scrollBy({ top: top - rest(sheet) + place.ratio * height, behavior: "instant" });
    }
    function restore(event?: PopStateEvent) {
      document.querySelector<HTMLDialogElement>("dialog[open]")?.close();
      const sheet = document.getElementById(location.hash.slice(1));
      const known = all.find((other) => other === sheet) ?? all[0];
      place = (event ?? history).state ?? { id: known.id, ratio: 0 };
      hold();
      // A jump that is still gliding would add its last step to this one.
      if (event) requestAnimationFrame(hold);
      if (location.hash) land(known);
    }
    settle.current = () => {
      const hash = id === "top" ? "" : `#${id}`;
      history.replaceState(place, "", addresses[i18n.language as Locale] + location.search + hash);
    };
    function sync() {
      frame = 0;
      // Late fonts, another language or another window change the heights. The reader stays where they were.
      if (root.offsetHeight !== tall) {
        tall = root.offsetHeight;
        hold();
      }
      const line = bar.offsetHeight + (innerHeight - bar.offsetHeight) * 0.45;
      for (const sheet of all) {
        const { top, height } = sheet.getBoundingClientRect();
        if (top <= line) id = sheet.id;
        if (top <= bar.offsetHeight * 0.8) place = { id: sheet.id, ratio: (rest(sheet) - top) / height };
      }
      setCurrent(id);
      setUnder(place.id);
      clearTimeout(timer);
      timer = window.setTimeout(settle.current, 150);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync);
    }
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    restore();
    sync();
    // Words that are still below the window come in once, when the reader gets to them.
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.classList.replace("ahead", "seen");
          reveal.unobserve(target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    for (const target of root.querySelectorAll(".chapter-copy > *, .closing .intro > *")) {
      if (target.getBoundingClientRect().top < innerHeight) continue;
      target.classList.add("ahead");
      reveal.observe(target);
    }
    const sizes = new ResizeObserver(sync);
    sizes.observe(root);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("popstate", restore);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      reveal.disconnect();
      sizes.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("popstate", restore);
      history.scrollRestoration = previous;
    };
  }, [i18n]);

  function jump(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = event.currentTarget.hash.slice(1);
    const target = document.getElementById(id)!;
    event.preventDefault();
    // Back returns to where the reader was, not to where the page last came to rest.
    if (history.state) settle.current();
    const hash = id === "top" ? "" : `#${id}`;
    if (location.hash !== hash) history.pushState(null, "", location.pathname + location.search + hash);
    const animate = event.detail > 0 && !matchMedia(reduced).matches;
    target.scrollIntoView({ behavior: animate ? "smooth" : "instant" });
    land(target);
  }

  function write(text: string, writing: boolean) {
    draft.current = [text, writing];
    stage.current?.write(text, writing);
  }

  function changeLanguage(next: Locale) {
    void i18n.changeLanguage(next).then(() => settle.current());
  }

  return (
    <>
      <header className="bar" data-over={under}>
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
            <div className="lang" role="group" aria-label={t("visit.language")}>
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
            <a
              className="press contact"
              href="#contato"
              onClick={jump}
              aria-current={current === "contato" ? "location" : undefined}
            >
              {t("visit.contact")}
            </a>
          </div>
        </div>
      </header>
      <div ref={sheets} className={show === "still" ? "still" : undefined}>
        <main>
          <section id="top" className="sheet door" aria-labelledby="name">
            <div className="wrap stand">
              <div className="intro">
                <h1 id="name">
                  {door.name.split(" ").map((word) => (
                    <span key={word}>{word} </span>
                  ))}
                </h1>
                <p>
                  {door[locale]} <span className="play">{door.play[locale]}</span>
                </p>
                <div className="social">
                  <a className="press" href={`mailto:${contact.email}`}>
                    {contact.email}
                    <ArrowUpRight size={17} />
                  </a>
                  <a className="press" href={contact.linkedin} target="_blank" rel="noopener noreferrer">
                    {t("visit.linkedin")}
                    <span className="sr-only">{t("visit.newTab")}</span>
                    <ArrowUpRight size={17} />
                  </a>
                </div>
              </div>
              <ObjectView id="top" label={t("visit.objects.top")} show={show} />
              <div className="foot">
                <a href={`#${pieces[0].id}`} className="press" onClick={jump}>
                  <span className="round">
                    <ArrowDown size={19} />
                  </span>
                  {t("visit.projects")}
                </a>
                <Here locale={locale} />
              </div>
            </div>
          </section>
          {pieces.map((piece) => (
            <Chapter key={piece.id} piece={piece} locale={locale} show={show} onInspect={inspect} />
          ))}
        </main>
        <Closing locale={locale} show={show} onWrite={write} onJump={jump} />
      </div>
    </>
  );
}

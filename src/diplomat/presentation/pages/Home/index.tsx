import { useTranslation } from "react-i18next";
import { useSystem } from "@/system";
import { useAuthSession } from "@/shared/lib/auth/useAuthSession";
import { Reveal } from "@/shared/components/Reveal";
import { Button } from "@/shared/components/ui/button";

export default function HomePage() {
  const { t } = useTranslation();
  const { router } = useSystem();
  const { user, loading } = useAuthSession();

  return (
    <div className="relative mx-auto flex w-full max-w-[980px] flex-col gap-16 pb-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-6 h-[420px] bg-[radial-gradient(ellipse_at_top,var(--color-fill),transparent_68%)]"
      />

      <header className="relative flex flex-col items-start gap-5 pt-8 sm:pt-16">
        <p className="m-0 text-[13px] font-medium tracking-[0.04em] text-muted">
          {t("pages.home.subtitle")}
        </p>
        <h1 className="m-0 max-w-[14ch] text-[clamp(2.75rem,7vw,5.25rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-foreground">
          {t("pages.home.headline")}
        </h1>
        <p className="m-0 max-w-[36rem] text-[1.2rem] leading-snug tracking-[-0.018em] text-muted sm:text-[1.35rem]">
          {t("pages.home.lede")}
        </p>
        {!loading && !user ? (
          <div>
            <Button size="lg" onClick={() => router.navigate("/login")}>
              {t("common.login")}
            </Button>
          </div>
        ) : null}
      </header>

      <div className="relative grid gap-4 md:grid-cols-2">
        <Reveal>
          <article className="flex min-h-64 flex-col rounded-[28px] bg-primary p-8 text-surface sm:min-h-80 sm:p-10">
            <h2 className="m-0 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.03em]">
              {t("pages.home.tile1Title")}
            </h2>
            <p className="m-0 mt-3 max-w-[28ch] text-[17px] leading-snug text-[color-mix(in_srgb,var(--color-surface)_78%,transparent)]">
              {t("pages.home.tile1Body")}
            </p>
          </article>
        </Reveal>
        <Reveal delay={80}>
          <article className="flex min-h-64 flex-col rounded-[28px] border border-border bg-surface p-8 sm:min-h-80 sm:p-10">
            <h2 className="m-0 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.03em] text-foreground">
              {t("pages.home.tile2Title")}
            </h2>
            <p className="m-0 mt-3 max-w-[28ch] text-[17px] leading-snug text-muted">
              {t("pages.home.tile2Body")}
            </p>
          </article>
        </Reveal>
      </div>

      <Reveal>
        <p className="m-0 max-w-[36rem] text-[15px] leading-relaxed text-muted">
          {t("pages.home.section2Body")}
        </p>
      </Reveal>
    </div>
  );
}

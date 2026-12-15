import { Settings2 } from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import { useTranslation } from "react-i18next";
import config from "@/config";
import { setAppLocale } from "@/shared/i18n/initI18n";
import { type Locale } from "@/shared/i18n/types";
import { useColorScheme } from "@/shared/theme/useColorScheme";
import { type ColorSchemePreference } from "@/shared/theme/types";
import { cn } from "@/shared/lib/utils/cn";

function SegmentButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "rounded-full px-3 py-1.5 text-xs font-medium transition-[transform,background-color,color] duration-150 ease-out-strong active:scale-[0.97] motion-reduce:transition-[background-color,color] motion-reduce:active:scale-100",
        active
          ? "bg-surface text-foreground shadow-sm"
          : "text-muted fine-hover:hover:text-foreground",
      )}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export function PreferencesMenu() {
  const { t } = useTranslation();

  return (
    <Popover.Root>
      <Popover.Trigger
        className="inline-flex size-10 items-center justify-center rounded-full text-foreground transition-[transform,background-color] duration-150 ease-out-strong fine-hover:hover:bg-fill active:scale-[0.97] motion-reduce:transition-colors motion-reduce:active:scale-100"
        aria-label={t("common.preferences.theme")}
      >
        <Settings2 className="size-5" strokeWidth={1.75} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={8} className="z-50">
          <Popover.Popup className="w-72 origin-[var(--transform-origin)] rounded-[var(--radius-md)] border border-border bg-surface p-4 shadow-lg outline-none transition-[opacity,transform] duration-150 ease-out-strong data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:scale-[0.97] data-starting-style:opacity-0 motion-reduce:transition-opacity motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100">
            <Popover.Title className="sr-only">
              {t("common.preferences.theme")}
            </Popover.Title>
            <PreferencesSettings />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function PreferencesSettings() {
  const { t, i18n } = useTranslation();
  const { preference, setPreference } = useColorScheme();

  const themeOptions: Array<{
    value: ColorSchemePreference;
    label: string;
  }> = [
    { value: "system", label: t("common.preferences.themeSystem") },
    { value: "light", label: t("common.preferences.themeLight") },
    { value: "dark", label: t("common.preferences.themeDark") },
  ];

  const localeLabelsFull: Record<Locale, string> = {
    pt: "Português",
    en: "English",
    es: "Español",
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          {t("common.preferences.language")}
        </p>
        <div className="flex flex-wrap gap-2">
          {config.i18n.supportedLocales.map((locale) => (
            <SegmentButton
              key={locale}
              active={i18n.language === locale}
              label={localeLabelsFull[locale]}
              onClick={() => setAppLocale(locale)}
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          {t("common.preferences.theme")}
        </p>
        <div className="flex flex-wrap gap-2">
          {themeOptions.map((option) => (
            <SegmentButton
              key={option.value}
              active={preference === option.value}
              label={option.label}
              onClick={() => setPreference(option.value)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

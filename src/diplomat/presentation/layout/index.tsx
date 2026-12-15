import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Header from "@/diplomat/presentation/components/Common/Header";
import Menu from "@/diplomat/presentation/components/Common/Menu";
import Footer from "@/diplomat/presentation/components/Common/Footer";
import { useSystem } from "@/system";
import config from "@/config";
import { formatApplicationName } from "@/shared/theme/formatApplicationName";
import { layout } from "@/shared/theme/layout";
import { ErrorBoundary } from "react-error-boundary";
import Error from "@/diplomat/presentation/pages/Error";
import { Sheet, SheetContent } from "@/shared/components/ui/sheet";
import { cn } from "@/shared/lib/utils/cn";

function useIsMobile() {
  const query = `(max-width: ${layout.mobileBreakpoint}px)`;
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia(query).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setIsMobile(media.matches);

    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);

  return isMobile;
}

export default function PageLayout() {
  const isMobile = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(
    () => window.innerWidth > layout.mobileBreakpoint,
  );
  const { router } = useSystem();
  const appTitle = formatApplicationName(config.applicationName);

  useEffect(() => {
    setMenuOpen(window.innerWidth > layout.mobileBreakpoint);
  }, [isMobile]);

  const closeMobileMenu = () => {
    if (isMobile) {
      setMenuOpen(false);
    }
  };
  const toggleMenu = () => setMenuOpen((current) => !current);

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-background">
      <Header
        text={appTitle}
        onToggleHeader={toggleMenu}
        onToggleMenu={closeMobileMenu}
        navigate={router.navigate}
      />

      <div className="flex min-h-0 flex-1">
        {isMobile ? (
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetContent side="left" className="p-0">
              <Menu onMenuItemClick={closeMobileMenu} />
            </SheetContent>
          </Sheet>
        ) : (
          <aside
            inert={!menuOpen}
            className={cn(
              "shrink-0 overflow-hidden bg-surface transition-[width] duration-[240ms] ease-in-out-strong motion-reduce:transition-none",
              menuOpen ? "w-[260px] border-r border-border" : "w-0",
            )}
          >
            <div
              className="w-[260px]"
              style={{ paddingTop: layout.headerHeight }}
            >
              <Menu onMenuItemClick={closeMobileMenu} />
            </div>
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1 overflow-y-auto bg-background">
            <div
              className="flex min-h-full flex-col"
              style={{
                paddingTop: layout.headerHeight,
                paddingInline: layout.contentPadding,
                paddingBottom: layout.contentPadding,
              }}
            >
              <div className="page-stage flex-1">
                <ErrorBoundary FallbackComponent={Error}>
                  <Outlet />
                </ErrorBoundary>
              </div>
              <Footer />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

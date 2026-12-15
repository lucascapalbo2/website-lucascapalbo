import { Suspense, useCallback, useEffect, useMemo } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { initializeApp } from "firebase/app";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import SystemProvider from "@/composition/system";
import { FirebaseAuthAdapter, makeSystem } from "@/composition/makeSystem";
import { ColorSchemeProvider } from "@/shared/theme/ColorSchemeProvider";
import { formatApplicationName } from "@/shared/theme/formatApplicationName";
import { SpinnerOverlay } from "@/shared/components/ui/spinner";
import config from "@/config";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function App() {
  const navigate = useNavigate();
  const transitionNavigate = useCallback(
    (path: string) => {
      if (path === window.location.pathname) {
        return;
      }

      const involvesLogin =
        path === "/login" || window.location.pathname === "/login";

      void navigate(path, { viewTransition: !involvesLogin });
    },
    [navigate],
  );

  const firebaseApp = useMemo(
    () => initializeApp(config.firebaseConfig),
    [],
  );
  const authClient = useMemo(
    () => new FirebaseAuthAdapter(firebaseApp, "popup"),
    [firebaseApp],
  );
  const system = useMemo(
    () => makeSystem(authClient, transitionNavigate),
    [authClient, transitionNavigate],
  );

  const documentTitle = useMemo(
    () => formatApplicationName(config.applicationName),
    [],
  );

  useEffect(() => {
    document.title = documentTitle;
  }, [documentTitle]);

  useEffect(() => {
    void authClient.handleRedirectResult?.().catch((error: unknown) => {
      console.error("Failed to handle auth redirect:", error);
    });
  }, [authClient]);

  return (
    <SystemProvider {...system}>
      <QueryClientProvider client={queryClient}>
        <ColorSchemeProvider theme={config.theme}>
          <Suspense fallback={<SpinnerOverlay />}>
            <Outlet />
          </Suspense>
          <Toaster position="top-center" />
        </ColorSchemeProvider>
      </QueryClientProvider>
    </SystemProvider>
  );
}

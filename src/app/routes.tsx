import { createBrowserRouter, Navigate } from "react-router-dom";
import { App } from "@/app/App";
import { HomePage, MePage, TestePage } from "@/app/lazyPages";
import Auth from "@/diplomat/presentation/pages/Auth";
import PageLayout from "@/diplomat/presentation/layout";
import { PrivateRoute } from "@/shared/lib/auth/PrivateRoute";

export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      { path: "/", element: <Navigate to="/home" replace /> },
      {
        element: <PageLayout />,
        children: [
          { path: "/home", element: <HomePage /> },
          { path: "/login", element: <Auth /> },
          {
            path: "/teste",
            element: (
              <PrivateRoute>
                <TestePage />
              </PrivateRoute>
            ),
          },
          {
            path: "/me",
            element: (
              <PrivateRoute>
                <MePage />
              </PrivateRoute>
            ),
          },
        ],
      },
      { path: "*", element: <Navigate to="/home" replace /> },
    ],
  },
]);

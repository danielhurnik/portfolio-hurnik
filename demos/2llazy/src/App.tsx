import { startTransition, useEffect, useState, type ReactNode } from "react";
import { Box, ButtonBase, Snackbar, SnackbarContent, Typography } from "@mui/material";
import { AppShell } from "@/components/AppShell";
import { Providers } from "@/components/Providers";
import { linkSx, ui } from "@/theme/tokens";
import DashboardLoading from "@/app/dashboard/loading";
import FavouritesLoading from "@/app/favourites/loading";
import InterviewsLoading from "@/app/interviews/loading";
import SettingsLoading from "@/app/settings/loading";
import StatsLoading from "@/app/stats/loading";
import { clearNotice, useNotice } from "./notice";
import { usePlace } from "./shims/router";

type Page = (props: { searchParams: Promise<Record<string, string>> }) => Promise<ReactNode>;

interface Route {
  load: () => Promise<{ default: unknown }>;
  loading: ReactNode;
}

/** Upstream's pages are async server components. Here they run in the browser, against the in-memory database. */
const ROUTES: Record<string, Route> = {
  "/": { load: () => import("@/app/page"), loading: null },
  "/favourites": { load: () => import("@/app/favourites/page"), loading: <FavouritesLoading /> },
  "/dashboard": { load: () => import("@/app/dashboard/page"), loading: <DashboardLoading /> },
  "/interviews": { load: () => import("@/app/interviews/page"), loading: <InterviewsLoading /> },
  "/stats": { load: () => import("@/app/stats/page"), loading: <StatsLoading /> },
  "/settings": { load: () => import("@/app/settings/page"), loading: <SettingsLoading /> },
};

const NOTICE_MS = 5000;
/** The same width and margins as upstream's page. */
const CONTENT_WIDTH = { width: "100%", maxWidth: 1240, mx: "auto", px: { xs: 2, md: 5 } } as const;

function CurrentPage() {
  const { path, search, version } = usePlace();
  const [shown, setShown] = useState<{ path: string; element: ReactNode } | null>(null);
  const route = ROUTES[path] ?? ROUTES["/"];

  useEffect(clearNotice, [path]);

  useEffect(() => {
    let isCurrent = true;
    void route.load().then(async (module) => {
      const page = module.default as Page;
      const element = await page({ searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(search))) });
      if (isCurrent) startTransition(() => setShown({ path, element }));
    });
    return () => {
      isCurrent = false;
    };
  }, [route, path, search, version]);

  return <div key={path}>{shown?.path === path ? shown.element : route.loading}</div>;
}

function DemoStrip() {
  return (
    <Box
      component="aside"
      aria-label="About this demo"
      sx={{
        position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 1000,
        bgcolor: ui.raised, borderTop: `1px solid ${ui.line}`,
      }}
    >
      <Box sx={{ ...CONTENT_WIDTH, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, py: 1 }}>
        <Typography sx={{ fontSize: "0.8125rem", lineHeight: "20px", color: ui.textMuted }}>
          Demo: the postings, companies and user are invented, and no job board is contacted. Your changes stay in this tab.
        </Typography>
        <ButtonBase
          onClick={() => {
            window.location.hash = "#/";
            window.location.reload();
          }}
          sx={{ ...linkSx, flexShrink: 0 }}
        >
          Reset
        </ButtonBase>
      </Box>
    </Box>
  );
}

function Notice() {
  const notice = useNotice();
  return (
    <Snackbar
      key={notice?.id}
      open={notice !== null}
      autoHideDuration={NOTICE_MS}
      onClose={(_event, reason) => reason !== "clickaway" && clearNotice()}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      sx={{ bottom: { xs: 72, sm: 56 } }}
    >
      <SnackbarContent
        message={notice?.text}
        sx={{ bgcolor: ui.masthead, color: ui.accentInk }}
      />
    </Snackbar>
  );
}

export function App() {
  return (
    <Providers>
      <AppShell>
        <CurrentPage />
      </AppShell>
      <DemoStrip />
      <Notice />
    </Providers>
  );
}

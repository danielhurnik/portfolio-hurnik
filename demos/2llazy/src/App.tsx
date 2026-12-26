import { startTransition, useEffect, useState, type ReactNode } from "react";
import { Box, ButtonBase, Snackbar, SnackbarContent, ThemeProvider, Typography, createTheme } from "@mui/material";
import { AppShell } from "@/components/AppShell";
import { Providers } from "@/components/Providers";
import { theme } from "@/theme/theme";
import { fonts, ui } from "@/theme/tokens";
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
const STRIP_LEFT = { xs: "60px", md: "220px" };

const demoTheme = createTheme(theme, {
  components: { MuiTooltip: { defaultProps: { enterDelay: 150, enterTouchDelay: 0, leaveTouchDelay: 100 } } },
});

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
        position: "fixed", left: STRIP_LEFT, right: 0, bottom: 0, zIndex: 1000,
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2,
        px: { xs: 2, sm: 3, md: 5 }, py: 0.75, bgcolor: ui.sidebar, borderTop: `1px solid ${ui.line}`,
      }}
    >
      <Typography sx={{ fontSize: "0.75rem", lineHeight: 1.4, color: ui.textMuted }}>
        Demo: the postings, companies and user are invented, and no job board is contacted. Your changes stay in this tab.
      </Typography>
      <ButtonBase
        onClick={() => {
          window.location.hash = "#/";
          window.location.reload();
        }}
        sx={{ flexShrink: 0, fontFamily: fonts.mono, fontSize: "0.75rem", color: ui.text, textDecoration: "underline", textUnderlineOffset: 3, py: 0.5 }}
      >
        Reset
      </ButtonBase>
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
        sx={{ bgcolor: ui.raised, color: ui.text, border: `1px solid ${ui.lineStrong}` }}
      />
    </Snackbar>
  );
}

export function App() {
  return (
    <Providers>
      <ThemeProvider theme={demoTheme}>
        <AppShell>
          <CurrentPage />
        </AppShell>
        <DemoStrip />
        <Notice />
      </ThemeProvider>
    </Providers>
  );
}

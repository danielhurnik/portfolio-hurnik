import { Typography } from "@mui/material";
import { SettingsSection } from "@/components/ui/SettingsSection";

export function GoogleCalendarCard() {
  return (
    <SettingsSection title="Google Calendar" description="Not available in this demo.">
      <Typography>
        Connecting it needs a Google sign-in. In the app it copies your interviews and events to your Google Calendar and
        shows your Google events next to them.
      </Typography>
    </SettingsSection>
  );
}

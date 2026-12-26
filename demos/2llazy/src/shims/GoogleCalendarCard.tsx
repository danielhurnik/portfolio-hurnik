import { Card, CardContent, Typography } from "@mui/material";

export function GoogleCalendarCard() {
  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Typography variant="h6">Google Calendar</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          Not available in this demo, because it needs a Google sign-in. In the app it copies your interviews and events
          to your Google Calendar.
        </Typography>
      </CardContent>
    </Card>
  );
}

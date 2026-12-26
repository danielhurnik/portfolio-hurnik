import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { ui } from "@/theme/tokens";

export { AutoApplyPanel, evidenceUrlFor } from "@/components/dashboard/AutoApplyPanel";

/** Filling in a form drives a real browser on the user's computer, so the demo says so and stops here. */
export function AutoApplyConfirmDialog({ onCancel }: { onCancel: () => void }) {
  return (
    <Dialog open onClose={onCancel} fullWidth maxWidth="xs">
      <DialogTitle>Not available in this demo</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ color: ui.textMuted }}>
          This step opens a real browser window on your computer, which a web page cannot do. In the app it fills in the
          application form with your profile, CV and message, then stops. You check it and send it yourself.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onCancel}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

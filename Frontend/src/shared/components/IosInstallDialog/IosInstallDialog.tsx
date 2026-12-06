import type { ReactNode } from 'react';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AddBoxOutlined from '@mui/icons-material/AddBoxOutlined';
import IosShare from '@mui/icons-material/IosShare';
import { LogoMark } from '@/shared/components/Logo';

interface IosInstallDialogProps {
  open: boolean;
  onClose: () => void;
  appName: string;
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
      <Avatar sx={{ width: 28, height: 28, fontSize: 14, bgcolor: 'primary.main' }}>{n}</Avatar>
      <Typography variant="body2" component="div" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
        {children}
      </Typography>
    </Stack>
  );
}

/** "Add to Home Screen" steps for iPhone/iPad, where websites can't open an install dialog. */
export function IosInstallDialog({ open, onClose, appName }: IosInstallDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <LogoMark size={36} />
          <span>Install {appName}</span>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Add it to your Home Screen to open it like an app: full screen, and even without internet.
        </Typography>
        <Stack spacing={2}>
          <Step n={1}>
            Tap the <strong>Share</strong> button <IosShare fontSize="small" color="primary" aria-label="Share icon" /> in
            the browser bar
          </Step>
          <Step n={2}>
            Scroll down and tap <strong>Add to Home Screen</strong>
            <AddBoxOutlined fontSize="small" color="primary" aria-hidden />
          </Step>
          <Step n={3}>
            Tap <strong>Add</strong> in the top-right corner
          </Step>
        </Stack>
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2 }}>
          The installed app keeps its own sign-in, so you’ll sign in once more the first time you open it.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="contained" onClick={onClose}>
          Got it
        </Button>
      </DialogActions>
    </Dialog>
  );
}

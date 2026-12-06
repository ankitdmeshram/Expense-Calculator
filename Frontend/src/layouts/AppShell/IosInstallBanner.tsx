import { useState } from 'react';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Slide from '@mui/material/Slide';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import { env } from '@/config/env';
import { IosInstallDialog } from '@/shared/components/IosInstallDialog';
import { LogoMark } from '@/shared/components/Logo';
import { installHintStorage } from '@/services/pwa/installHintStorage';
import { useInstallPrompt } from '@/services/pwa/installPrompt';

/**
 * iPhone/iPad only, when the app isn't installed: a small card at the bottom suggesting
 * "Add to Home Screen". "Not now" hides it for 30 days; the account menu still has "Install app".
 */
export function IosInstallBanner() {
  const { needsManualInstall } = useInstallPrompt();
  const [hidden, setHidden] = useState(() => installHintStorage.isSnoozed());
  const [howOpen, setHowOpen] = useState(false);

  if (!needsManualInstall) return null;

  const dismiss = () => {
    installHintStorage.snooze();
    setHidden(true);
  };

  return (
    <>
      <Slide direction="up" in={!hidden} mountOnEnter unmountOnExit>
        <Paper
          elevation={8}
          role="region"
          aria-label="Install the app"
          sx={{
            position: 'fixed',
            left: 12,
            right: 12,
            bottom: 'calc(12px + env(safe-area-inset-bottom))',
            zIndex: (theme) => theme.zIndex.snackbar - 1,
            p: 1.5,
            maxWidth: 480,
            mx: 'auto',
            borderRadius: 3,
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <LogoMark size={40} />
            <Stack sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle2">Install {env.appName}</Typography>
              <Typography variant="caption" color="text.secondary">
                Add it to your Home Screen for quick, full-screen access.
              </Typography>
            </Stack>
            <Button size="small" variant="contained" onClick={() => setHowOpen(true)}>
              How
            </Button>
            <IconButton size="small" aria-label="Not now" onClick={dismiss}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Paper>
      </Slide>
      <IosInstallDialog open={howOpen} onClose={() => setHowOpen(false)} appName={env.appName} />
    </>
  );
}

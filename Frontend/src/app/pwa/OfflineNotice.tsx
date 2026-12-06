import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import CloudOffOutlined from '@mui/icons-material/CloudOffOutlined';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';

/** Stays on screen while the device is offline: the app opens, but data needs the server. */
export function OfflineNotice() {
  const online = useOnlineStatus();
  return (
    <Snackbar open={!online} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}>
      <Alert severity="warning" variant="filled" icon={<CloudOffOutlined />}>
        You’re offline. Your expenses will load and save again once you reconnect.
      </Alert>
    </Snackbar>
  );
}

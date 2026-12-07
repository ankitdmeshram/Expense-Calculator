import { useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ChevronRight from '@mui/icons-material/ChevronRight';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import LabelOutlined from '@mui/icons-material/LabelOutlined';
import { PageHeader } from '@/shared/components/PageHeader';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { useCategories } from '../hooks/useCategories';
import { categoryService } from '../services/categoryService';
import type { Category } from '../types/category.types';
import { CategoryAvatar } from './CategoryAvatar';
import { CategoryFormDialog } from './CategoryFormDialog';
import { DeleteCategoryDialog } from './DeleteCategoryDialog';

type Notice = { severity: 'success' | 'error'; message: string } | null;

const usage = (count: number) => (count === 0 ? 'No expenses' : `${count} ${count === 1 ? 'expense' : 'expenses'}`);

interface CategoriesViewProps {
  /** Link to the category's expenses (given by the page: the expenses list is another feature). */
  expensesLink?: (category: Category) => string;
}

/**
 * The Categories screen: your own categories (create, edit, delete) and the built-in ones. A category with
 * expenses opens them.
 */
export function CategoriesView({ expensesLink }: CategoriesViewProps) {
  const { data, error, loading, refetch } = useCategories();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const own = data?.filter((c) => !c.isDefault) ?? [];

  /** Avatar, name and count; a link to its expenses when it has any. */
  const row = (category: Category, end?: ReactNode) => {
    const content = (
      <>
        <ListItemAvatar>
          <CategoryAvatar category={category} />
        </ListItemAvatar>
        <ListItemText
          primary={category.name}
          secondary={usage(category.expenseCount)}
          slotProps={{ primary: { noWrap: true } }}
        />
        {end}
      </>
    );
    const href = category.expenseCount > 0 ? expensesLink?.(category) : undefined;
    return href ? (
      <ListItemButton component={RouterLink} to={href} aria-label={`${category.name}: show its expenses`}>
        {content}
      </ListItemButton>
    ) : (
      <Box sx={{ display: 'flex', alignItems: 'center', width: 1, px: 2, py: 1 }}>{content}</Box>
    );
  };
  const chevron = expensesLink && <ChevronRight sx={{ color: 'text.disabled', ml: 1 }} />;
  const defaults = data?.filter((c) => c.isDefault) ?? [];

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await categoryService.remove(toDelete.id);
      setNotice({ severity: 'success', message: `Deleted “${toDelete.name}”` });
      setToDelete(null);
      refetch();
    } catch (err) {
      setNotice({ severity: 'error', message: getErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  const newButton = (
    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
      New category
    </Button>
  );

  return (
    <>
      <PageHeader title="Categories" subtitle="Group your expenses your way" actions={newButton} />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={refetch}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Stack spacing={3}>
        <Card>
          <CardHeader
            title="Your categories"
            subheader={data ? `${own.length} of your own` : undefined}
            slotProps={{ title: { variant: 'h6' } }}
          />
          <Divider />
          <LinearProgress sx={{ visibility: loading ? 'visible' : 'hidden' }} />
          {data && own.length === 0 ? (
            <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 6, px: 2 }}>
              <LabelOutlined sx={{ fontSize: 48, color: 'text.disabled' }} />
              <Box>
                <Typography variant="h6">No categories of your own yet</Typography>
                <Typography variant="body2" color="text.secondary">
                  Create one for anything the built-in list doesn’t cover, like Pets or Subscriptions.
                </Typography>
              </Box>
              {newButton}
            </Stack>
          ) : (
            <List disablePadding>
              {own.map((category) => (
                <ListItem
                  key={category.id}
                  divider
                  disablePadding
                  secondaryAction={
                    <>
                      <Tooltip title="Edit">
                        <IconButton aria-label={`Edit ${category.name}`} onClick={() => setEditing(category)}>
                          <EditOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton
                          color="error"
                          aria-label={`Delete ${category.name}`}
                          onClick={() => setToDelete(category)}
                        >
                          <DeleteOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </>
                  }
                  sx={{ '& > .MuiListItemButton-root, & > .MuiBox-root': { pr: 13 } }}
                >
                  {row(category)}
                </ListItem>
              ))}
            </List>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Built-in categories"
            subheader="Available to everyone; they can’t be changed or deleted"
            slotProps={{ title: { variant: 'h6' } }}
          />
          <Divider />
          <List disablePadding>
            {defaults.map((category) => (
              <ListItem key={category.id} divider disablePadding>
                {row(category, category.expenseCount > 0 && chevron)}
              </ListItem>
            ))}
          </List>
        </Card>
      </Stack>

      <CategoryFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={(category) => {
          setCreating(false);
          setNotice({ severity: 'success', message: `Created “${category.name}”` });
          refetch();
        }}
      />
      <CategoryFormDialog
        open={!!editing}
        category={editing}
        onClose={() => setEditing(null)}
        onSaved={(category) => {
          setEditing(null);
          setNotice({ severity: 'success', message: `Saved “${category.name}”` });
          refetch();
        }}
      />
      <DeleteCategoryDialog
        category={toDelete}
        deleting={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
      <Snackbar
        open={!!notice}
        autoHideDuration={3000}
        onClose={() => setNotice(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {notice ? (
          <Alert severity={notice.severity} variant="filled" onClose={() => setNotice(null)}>
            {notice.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import ListItemIcon from '@mui/material/ListItemIcon';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { CategoryAvatar, type CategoryRef } from '@/features/categories';
import { HttpError } from '@/services/http/httpClient';
import { AccountSelect, withAccount, type AccountOption } from '@/shared/components/AccountSelect';
import { todayISO } from '@/shared/utils/dates';
import { shiftBillingDate } from '@/shared/utils/dueDates';
import { currencySymbol, formatCurrency } from '@/shared/utils/formatCurrency';
import { formatDate } from '@/shared/utils/formatDate';
import { getErrorMessage } from '@/shared/utils/getErrorMessage';
import { loanFormSchema, type LoanFormInput, type LoanFormValues } from '../schemas/loan.schemas';
import { loanService } from '../services/loanService';
import type { Loan } from '../types/loan.types';
import { emiFor } from '../utils/amortization';
import { LOAN_TYPE_KEYS, LOAN_TYPES, monthYear, previewLoan, tenureLabel } from '../utils/loans';

/** Built-in "Loan EMI" category: the default for new loans. */
const DEFAULT_CATEGORY_ID = 'loan-emi';

/** Every field of the form, to tell which server errors can sit next to one. */
const FIELD_NAMES = loanFormSchema.shape;

const money = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

const toFormValues = (loan?: Loan | null): LoanFormInput =>
  loan
    ? {
        name: loan.name,
        type: loan.type,
        principal: money(loan.principal),
        disbursedAmount: loan.disbursedAmount === null ? '' : money(loan.disbursedAmount),
        annualRate: String(loan.annualRate),
        tenureMonths: String(loan.tenureMonths),
        emi: money(loan.emi),
        categoryId: loan.category.id,
        firstEmiDate: loan.firstEmiDate,
        instalmentsPaid: String(loan.instalmentsPaid),
        accountId: loan.account?.id ?? '',
        note: loan.note ?? '',
      }
    : {
        name: '',
        type: 'home',
        principal: '',
        disbursedAmount: '',
        annualRate: '',
        tenureMonths: '',
        emi: '',
        categoryId: DEFAULT_CATEGORY_ID,
        firstEmiDate: todayISO(),
        instalmentsPaid: '0',
        accountId: '',
        note: '',
      };

/** A complete 'YYYY-MM-DD' that exists, between 1900 and 2199. */
const isPlausibleDate = (value: string | undefined) => {
  if (!value || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/** A typed number, or null while it isn't one yet. */
const num = (text: string | undefined, max = Infinity) => {
  const n = Number(text?.trim());
  return text?.trim() && Number.isFinite(n) && n >= 0 && n <= max ? n : null;
};

interface LoanFormDialogProps {
  open: boolean;
  /** Edit this one; add a new one when omitted. */
  loan?: Loan | null;
  categories: CategoryRef[];
  /** Accounts EMIs can be paid from (open ones). None: the field is hidden. */
  accounts?: AccountOption[];
  onClose: () => void;
  onSaved: (loan: Loan) => void;
}

const NO_ACCOUNTS: AccountOption[] = [];

/**
 * Add or edit a loan. The EMI is worked out from the amount, rate and tenure as you type; it can be
 * overwritten with the figure on the loan statement (banks round). A preview shows what the loan costs.
 */
export function LoanFormDialog({
  open,
  loan,
  categories,
  accounts = NO_ACCOUNTS,
  onClose,
  onSaved,
}: LoanFormDialogProps) {
  const accountOptions = useMemo(() => withAccount(accounts, loan?.account), [accounts, loan]);
  const isEdit = !!loan;
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'));
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoanFormInput, unknown, LoanFormValues>({
    resolver: zodResolver(loanFormSchema),
    defaultValues: toFormValues(loan),
  });

  useEffect(() => {
    if (open) reset(toFormValues(loan));
  }, [open, loan, reset]);

  const options = useMemo(() => {
    const extra = loan?.category;
    return extra && !categories.some((c) => c.id === extra.id) ? [...categories, extra] : categories;
  }, [categories, loan]);

  // Live numbers for the EMI hint and the preview.
  const [principalText, rateText, tenureText, emiText, firstEmiDate, paidText, disbursedText] = useWatch({
    control,
    name: ['principal', 'annualRate', 'tenureMonths', 'emi', 'firstEmiDate', 'instalmentsPaid', 'disbursedAmount'],
  });
  const principal = num(principalText);
  const disbursed = num(disbursedText);
  // EMIs are on what has been paid out: the disbursed amount when it's given (and valid), else the sanction.
  const lent = principal && disbursed && disbursed <= principal ? disbursed : principal;
  const undisbursed = principal && lent ? Math.round((principal - lent) * 100) / 100 : 0;
  const rate = num(rateText, 60);
  const tenure = num(tenureText, 480);
  const validTenure = tenure !== null && Number.isInteger(tenure) && tenure >= 1 ? tenure : null;
  const calculated = lent && rate !== null && validTenure ? emiFor(lent, rate, validTenure) : null;
  const emi = num(emiText) || calculated;
  const paid = num(paidText) ?? 0;
  const preview =
    lent && rate !== null && validTenure && emi
      ? previewLoan({ principal: lent, annualRate: rate, tenureMonths: validTenure, emi }, paid)
      : null;
  // A date input passes half-typed values (e.g. year 0002 while typing 2025): only use a real, plausible date.
  const validDate = isPlausibleDate(firstEmiDate);
  const endDate =
    preview && validDate
      ? shiftBillingDate(firstEmiDate, preview.instalments - 1, Number(firstEmiDate.slice(8)))
      : null;
  const nextDate =
    preview && validDate && paid < preview.instalments
      ? shiftBillingDate(firstEmiDate, paid, Number(firstEmiDate.slice(8)))
      : null;

  const close = () => {
    if (isSubmitting) return;
    setServerError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async ({ note, accountId, ...values }) => {
    setServerError(null);
    const input = { ...values, accountId: accountId || null, note: note || null };
    try {
      const saved = loan ? await loanService.update(loan.id, input) : await loanService.create(input);
      onSaved(saved);
    } catch (error) {
      // Field errors from the server (e.g. "EMI too low") go next to their field.
      const details =
        error instanceof HttpError
          ? (error.body as { details?: Partial<Record<keyof LoanFormInput, string[]>> } | null)?.details
          : undefined;
      const fields = details ? (Object.keys(details) as (keyof LoanFormInput)[]) : [];
      if (fields.length && fields.every((f) => f in FIELD_NAMES)) {
        fields.forEach((f) => setError(f, { message: details![f]![0] }));
      } else {
        setServerError(getErrorMessage(error));
      }
    }
  });

  const rupee = { startAdornment: <InputAdornment position="start">{currencySymbol()}</InputAdornment> };

  return (
    <Dialog open={open} onClose={close} fullScreen={fullScreen} maxWidth="sm" fullWidth>
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle>{isEdit ? 'Edit loan' : 'Add loan'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <TextField
              label="Name"
              placeholder="e.g. HDFC home loan, iPhone EMI"
              autoFocus={!isEdit}
              {...register('name')}
              error={!!errors.name}
              helperText={errors.name?.message}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <TextField select label="Type" {...field} sx={{ flex: 1 }}>
                    {LOAN_TYPE_KEYS.map((key) => {
                      const { label, icon: Icon } = LOAN_TYPES[key];
                      return (
                        <MenuItem key={key} value={key}>
                          <ListItemIcon sx={{ minWidth: 32, verticalAlign: 'middle' }}>
                            <Icon fontSize="small" />
                          </ListItemIcon>
                          {label}
                        </MenuItem>
                      );
                    })}
                  </TextField>
                )}
              />
              <Controller
                name="categoryId"
                control={control}
                render={({ field }) => (
                  <TextField
                    select
                    label="Category"
                    {...field}
                    error={!!errors.categoryId}
                    helperText={errors.categoryId?.message}
                    sx={{ flex: 1 }}
                    slotProps={{
                      select: {
                        renderValue: (id) => options.find((c) => c.id === id)?.name ?? '',
                        MenuProps: { slotProps: { paper: { sx: { maxHeight: 360 } } } },
                      },
                    }}
                  >
                    {options.map((category) => (
                      <MenuItem key={category.id} value={category.id} sx={{ gap: 1.5 }}>
                        <CategoryAvatar category={category} size={28} />
                        {category.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Stack>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Sanctioned amount"
                placeholder="0"
                {...register('principal')}
                error={!!errors.principal}
                helperText={errors.principal?.message}
                sx={{ flex: 3 }}
                slotProps={{ input: rupee, htmlInput: { inputMode: 'decimal', autoComplete: 'off' } }}
              />
              <TextField
                label="Interest"
                placeholder="8.5"
                {...register('annualRate')}
                error={!!errors.annualRate}
                helperText={errors.annualRate?.message ?? 'Per year, fixed'}
                sx={{ flex: 2 }}
                slotProps={{
                  input: { endAdornment: <InputAdornment position="end">%</InputAdornment> },
                  htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
                }}
              />
            </Stack>
            <TextField
              label="Amount disbursed (optional)"
              placeholder={principal ? money(principal) : 'Same as sanctioned'}
              {...register('disbursedAmount')}
              error={!!errors.disbursedAmount}
              helperText={
                errors.disbursedAmount?.message ??
                (undisbursed > 0
                  ? `${formatCurrency(undisbursed)} yet to be disbursed. EMI and interest are on ${formatCurrency(lent!)}.`
                  : 'If the bank has paid out only part so far. EMI and interest are worked out on it.')
              }
              slotProps={{
                input: rupee,
                inputLabel: { shrink: true },
                htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
              }}
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Tenure"
                placeholder="240"
                {...register('tenureMonths')}
                error={!!errors.tenureMonths}
                helperText={errors.tenureMonths?.message ?? (validTenure ? tenureLabel(validTenure) : 'In months')}
                sx={{ flex: 1 }}
                slotProps={{
                  input: { endAdornment: <InputAdornment position="end">months</InputAdornment> },
                  htmlInput: { inputMode: 'numeric', autoComplete: 'off' },
                }}
              />
              <TextField
                label="First EMI date"
                type="date"
                {...register('firstEmiDate')}
                error={!!errors.firstEmiDate}
                helperText={errors.firstEmiDate?.message ?? 'EMIs fall on this day each month'}
                sx={{ flex: 1 }}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Stack>
            <Stack direction="row" spacing={2}>
              <TextField
                label="EMI"
                placeholder={calculated ? money(calculated) : 'Calculated'}
                {...register('emi')}
                error={!!errors.emi}
                helperText={
                  errors.emi?.message ??
                  (calculated
                    ? `Calculated: ${formatCurrency(calculated)}. Change it to match your statement.`
                    : 'Leave empty to calculate it')
                }
                sx={{ flex: 1 }}
                slotProps={{
                  input: rupee,
                  inputLabel: { shrink: true },
                  htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
                }}
              />
              <TextField
                label="EMIs already paid"
                {...register('instalmentsPaid')}
                error={!!errors.instalmentsPaid}
                helperText={
                  errors.instalmentsPaid?.message ??
                  (nextDate ? `Next EMI: ${formatDate(nextDate)}` : 'Before you started tracking it here')
                }
                sx={{ flex: 1 }}
                slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off' } }}
              />
            </Stack>

            {preview && (
              <Box sx={{ bgcolor: 'action.hover', borderRadius: 1, px: 2, py: 1.5 }}>
                <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 3, rowGap: 1 }}>
                  {[
                    ['Total interest', formatCurrency(preview.totalInterest)],
                    ['Total to repay', formatCurrency(preview.totalPayable)],
                    ['Outstanding now', formatCurrency(preview.outstanding)],
                    ['Last EMI', endDate ? monthYear(endDate) : '—'],
                  ].map(([label, value]) => (
                    <Box key={label}>
                      <Typography variant="caption" color="text.secondary">
                        {label}
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {value}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
                {preview.instalments < (validTenure ?? 0) && (
                  <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
                    At this EMI it’s repaid in {preview.instalments} months, before the tenure ends.
                  </Typography>
                )}
              </Box>
            )}

            {accountOptions.length > 0 && (
              <Controller
                name="accountId"
                control={control}
                render={({ field: { ref, ...field } }) => (
                  <AccountSelect
                    label="EMIs paid from (optional)"
                    {...field}
                    inputRef={ref}
                    options={accountOptions}
                    helperText="“Mark paid” takes the EMI from this account (you can change it there)"
                  />
                )}
              />
            )}
            <TextField
              label="Note (optional)"
              placeholder="e.g. Loan account ending 4821, auto-debit from savings"
              multiline
              minRows={2}
              {...register('note')}
              error={!!errors.note}
              helperText={
                errors.note?.message ??
                (isEdit ? 'Changing the first EMI date or EMIs paid restarts “Undo” from the new next EMI.' : undefined)
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Add loan'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

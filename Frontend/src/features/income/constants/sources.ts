import type { SvgIconComponent } from '@mui/icons-material';
import CardGiftcardOutlined from '@mui/icons-material/CardGiftcardOutlined';
import HomeWorkOutlined from '@mui/icons-material/HomeWorkOutlined';
import LaptopMacOutlined from '@mui/icons-material/LaptopMacOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import ReplayOutlined from '@mui/icons-material/ReplayOutlined';
import SavingsOutlined from '@mui/icons-material/SavingsOutlined';
import ShowChartOutlined from '@mui/icons-material/ShowChartOutlined';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import WorkOutlineOutlined from '@mui/icons-material/WorkOutlineOutlined';
import type { IncomeSource } from '../types/income.types';

interface SourceInfo {
  label: string;
  icon: SvgIconComponent;
  color: string;
}

/** Every source, in the order the form lists them. */
export const INCOME_SOURCES: Record<IncomeSource, SourceInfo> = {
  salary: { label: 'Salary', icon: WorkOutlineOutlined, color: '#2e7d32' },
  business: { label: 'Business', icon: StorefrontOutlined, color: '#00838f' },
  freelance: { label: 'Freelance', icon: LaptopMacOutlined, color: '#5e35b1' },
  interest: { label: 'Interest', icon: SavingsOutlined, color: '#f9a825' },
  dividend: { label: 'Dividends', icon: ShowChartOutlined, color: '#3949ab' },
  rent: { label: 'Rent', icon: HomeWorkOutlined, color: '#6d4c41' },
  refund: { label: 'Refund', icon: ReplayOutlined, color: '#0288d1' },
  gift: { label: 'Gift', icon: CardGiftcardOutlined, color: '#d81b60' },
  other: { label: 'Other', icon: PaymentsOutlined, color: '#757575' },
};

export const SOURCE_IDS = Object.keys(INCOME_SOURCES) as IncomeSource[];

export const isIncomeSource = (value: string | null): value is IncomeSource =>
  !!value && (SOURCE_IDS as string[]).includes(value);

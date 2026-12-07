import type { SvgIconComponent } from '@mui/icons-material';
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import BoltOutlined from '@mui/icons-material/BoltOutlined';
import BuildOutlined from '@mui/icons-material/BuildOutlined';
import CardGiftcardOutlined from '@mui/icons-material/CardGiftcardOutlined';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import CheckroomOutlined from '@mui/icons-material/CheckroomOutlined';
import ChildCareOutlined from '@mui/icons-material/ChildCareOutlined';
import DirectionsCarOutlined from '@mui/icons-material/DirectionsCarOutlined';
import FitnessCenterOutlined from '@mui/icons-material/FitnessCenterOutlined';
import FlightOutlined from '@mui/icons-material/FlightOutlined';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import LocalCafeOutlined from '@mui/icons-material/LocalCafeOutlined';
import LocalGasStationOutlined from '@mui/icons-material/LocalGasStationOutlined';
import LocalHospitalOutlined from '@mui/icons-material/LocalHospitalOutlined';
import MovieOutlined from '@mui/icons-material/MovieOutlined';
import MusicNoteOutlined from '@mui/icons-material/MusicNoteOutlined';
import PetsOutlined from '@mui/icons-material/PetsOutlined';
import PhoneIphoneOutlined from '@mui/icons-material/PhoneIphoneOutlined';
import ReceiptOutlined from '@mui/icons-material/ReceiptOutlined';
import RestaurantOutlined from '@mui/icons-material/RestaurantOutlined';
import SavingsOutlined from '@mui/icons-material/SavingsOutlined';
import SchoolOutlined from '@mui/icons-material/SchoolOutlined';
import ShoppingBagOutlined from '@mui/icons-material/ShoppingBagOutlined';
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined';
import SpaOutlined from '@mui/icons-material/SpaOutlined';
import SportsEsportsOutlined from '@mui/icons-material/SportsEsportsOutlined';
import SubscriptionsOutlined from '@mui/icons-material/SubscriptionsOutlined';
import WifiOutlined from '@mui/icons-material/WifiOutlined';
import WorkOutlineOutlined from '@mui/icons-material/WorkOutlineOutlined';

// Keep the keys in sync with Backend/src/modules/categories/category.types.ts (CATEGORY_ICONS).
export const CATEGORY_ICONS = {
  restaurant: { label: 'Restaurant', icon: RestaurantOutlined },
  coffee: { label: 'Coffee', icon: LocalCafeOutlined },
  groceries: { label: 'Groceries', icon: ShoppingCartOutlined },
  car: { label: 'Car', icon: DirectionsCarOutlined },
  fuel: { label: 'Fuel', icon: LocalGasStationOutlined },
  flight: { label: 'Travel', icon: FlightOutlined },
  home: { label: 'Home', icon: HomeOutlined },
  bolt: { label: 'Electricity', icon: BoltOutlined },
  phone: { label: 'Phone', icon: PhoneIphoneOutlined },
  wifi: { label: 'Internet', icon: WifiOutlined },
  shopping_bag: { label: 'Shopping', icon: ShoppingBagOutlined },
  clothes: { label: 'Clothes', icon: CheckroomOutlined },
  hospital: { label: 'Health', icon: LocalHospitalOutlined },
  fitness: { label: 'Fitness', icon: FitnessCenterOutlined },
  spa: { label: 'Self-care', icon: SpaOutlined },
  school: { label: 'Education', icon: SchoolOutlined },
  child: { label: 'Kids', icon: ChildCareOutlined },
  pets: { label: 'Pets', icon: PetsOutlined },
  movie: { label: 'Movies', icon: MovieOutlined },
  games: { label: 'Games', icon: SportsEsportsOutlined },
  music: { label: 'Music', icon: MusicNoteOutlined },
  gift: { label: 'Gifts', icon: CardGiftcardOutlined },
  savings: { label: 'Savings', icon: SavingsOutlined },
  work: { label: 'Work', icon: WorkOutlineOutlined },
  tools: { label: 'Repairs', icon: BuildOutlined },
  bill: { label: 'Bills', icon: ReceiptOutlined },
  subscription: { label: 'Subscriptions', icon: SubscriptionsOutlined },
  loan: { label: 'Loan', icon: AccountBalanceOutlined },
  category: { label: 'General', icon: CategoryOutlined },
} as const satisfies Record<string, { label: string; icon: SvgIconComponent }>;

export type CategoryIconKey = keyof typeof CATEGORY_ICONS;
export const CATEGORY_ICON_KEYS = Object.keys(CATEGORY_ICONS) as CategoryIconKey[];

export const isCategoryIconKey = (key: string): key is CategoryIconKey => key in CATEGORY_ICONS;

/** The icon component for a key; unknown keys get the generic icon instead of crashing. */
export const getCategoryIcon = (key: string): SvgIconComponent =>
  isCategoryIconKey(key) ? CATEGORY_ICONS[key].icon : CategoryOutlined;

/** Colours offered in the picker; readable on both light and dark backgrounds. */
export const CATEGORY_COLORS = [
  '#e53935',
  '#d81b60',
  '#8e24aa',
  '#5e35b1',
  '#3949ab',
  '#1e88e5',
  '#00897b',
  '#43a047',
  '#7cb342',
  '#f9a825',
  '#ef6c00',
  '#6d4c41',
  '#757575',
] as const;

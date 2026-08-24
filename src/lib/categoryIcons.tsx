import type { LucideIcon } from 'lucide-react'
import {
  Apple,
  Baby,
  Banknote,
  Beer,
  Bike,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  CakeSlice,
  Camera,
  Car,
  Circle,
  Clapperboard,
  Coffee,
  Coins,
  CookingPot,
  CreditCard,
  Droplets,
  Dumbbell,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  Hammer,
  HandCoins,
  HandHeart,
  Headphones,
  Heart,
  Home,
  Hotel,
  IceCreamCone,
  Landmark,
  Laptop,
  Lightbulb,
  Luggage,
  Music,
  Package,
  Palette,
  PawPrint,
  Phone,
  PiggyBank,
  Pill,
  Pizza,
  Plane,
  Receipt,
  Scissors,
  Shield,
  Shirt,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Store,
  Ticket,
  TrainFront,
  TrendingUp,
  Trophy,
  Truck,
  Tv,
  Umbrella,
  Users,
  Utensils,
  Wallet,
  Wifi,
  Wine,
  Wrench,
  Zap,
} from 'lucide-react'

/** Stable icon keys stored in localStorage */
export const CATEGORY_ICON_KEYS = [
  'utensils',
  'coffee',
  'cooking-pot',
  'pizza',
  'apple',
  'ice-cream',
  'cake',
  'beer',
  'wine',
  'car',
  'bus',
  'train',
  'bike',
  'fuel',
  'truck',
  'plane',
  'luggage',
  'hotel',
  'home',
  'zap',
  'lightbulb',
  'droplets',
  'wifi',
  'phone',
  'shopping-bag',
  'store',
  'shirt',
  'scissors',
  'sparkles',
  'heart',
  'stethoscope',
  'pill',
  'dumbbell',
  'clapperboard',
  'tv',
  'gamepad',
  'music',
  'headphones',
  'ticket',
  'camera',
  'palette',
  'trophy',
  'graduation-cap',
  'book-open',
  'briefcase',
  'laptop',
  'building',
  'trending-up',
  'gift',
  'hand-heart',
  'users',
  'baby',
  'paw-print',
  'wrench',
  'hammer',
  'package',
  'receipt',
  'credit-card',
  'wallet',
  'banknote',
  'coins',
  'hand-coins',
  'piggy-bank',
  'landmark',
  'shield',
  'umbrella',
  'circle',
] as const

export type CategoryIcon = (typeof CATEGORY_ICON_KEYS)[number]

export const CATEGORY_ICON_MAP: Record<CategoryIcon, LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  'cooking-pot': CookingPot,
  pizza: Pizza,
  apple: Apple,
  'ice-cream': IceCreamCone,
  cake: CakeSlice,
  beer: Beer,
  wine: Wine,
  car: Car,
  bus: Bus,
  train: TrainFront,
  bike: Bike,
  fuel: Fuel,
  truck: Truck,
  plane: Plane,
  luggage: Luggage,
  hotel: Hotel,
  home: Home,
  zap: Zap,
  lightbulb: Lightbulb,
  droplets: Droplets,
  wifi: Wifi,
  phone: Phone,
  'shopping-bag': ShoppingBag,
  store: Store,
  shirt: Shirt,
  scissors: Scissors,
  sparkles: Sparkles,
  heart: Heart,
  stethoscope: Stethoscope,
  pill: Pill,
  dumbbell: Dumbbell,
  clapperboard: Clapperboard,
  tv: Tv,
  gamepad: Gamepad2,
  music: Music,
  headphones: Headphones,
  ticket: Ticket,
  camera: Camera,
  palette: Palette,
  trophy: Trophy,
  'graduation-cap': GraduationCap,
  'book-open': BookOpen,
  briefcase: Briefcase,
  laptop: Laptop,
  building: Building2,
  'trending-up': TrendingUp,
  gift: Gift,
  'hand-heart': HandHeart,
  users: Users,
  baby: Baby,
  'paw-print': PawPrint,
  wrench: Wrench,
  hammer: Hammer,
  package: Package,
  receipt: Receipt,
  'credit-card': CreditCard,
  wallet: Wallet,
  banknote: Banknote,
  coins: Coins,
  'hand-coins': HandCoins,
  'piggy-bank': PiggyBank,
  landmark: Landmark,
  shield: Shield,
  umbrella: Umbrella,
  circle: Circle,
}

/**
 * Suggestion rules — more specific keywords should win via longest-match.
 * Include English + common Burmese budget labels.
 */
const SUGGEST_RULES: { icon: CategoryIcon; keywords: string[] }[] = [
  // Food & drink (specific first)
  {
    icon: 'coffee',
    keywords: [
      'coffee',
      'cafe',
      'café',
      'tea',
      'drink',
      'beverage',
      'smoothie',
      'juice',
      'ကော်ဖီ',
      'လက်ဖက်ရည်',
      'လက်ဖက်',
      'သောက်စရာ',
      'အချိုရည်',
    ],
  },
  {
    icon: 'pizza',
    keywords: ['pizza', 'burger', 'fast food', 'takeaway', 'takeout', 'ပီဇာ', 'ဘာဂါ'],
  },
  {
    icon: 'ice-cream',
    keywords: ['ice cream', 'icecream', 'dessert', 'snack', 'ချိုချဉ်', 'ရေခဲမုန့်', 'သရေစာ'],
  },
  {
    icon: 'cake',
    keywords: ['cake', 'bakery', 'pastry', 'birthday cake', 'ကိတ်', 'မုန့်'],
  },
  {
    icon: 'beer',
    keywords: ['beer', 'alcohol', 'bar', 'pub', 'ဘီယာ', 'အရက်'],
  },
  {
    icon: 'wine',
    keywords: ['wine', 'cocktail', 'ဝိုင်'],
  },
  {
    icon: 'apple',
    keywords: ['fruit', 'vegetable', 'produce', 'healthy food', 'သစ်သီး', 'ဟင်းသီးဟင်းရွက်'],
  },
  {
    icon: 'cooking-pot',
    keywords: [
      'grocery',
      'groceries',
      'cooking',
      'kitchen',
      'ingredient',
      'စားသောက်ကုန်',
      'ဟင်းချက်',
      'မီးဖိုချောင်',
    ],
  },
  {
    icon: 'utensils',
    keywords: [
      'food',
      'meal',
      'restaurant',
      'dining',
      'lunch',
      'dinner',
      'breakfast',
      'eat',
      'canteen',
      'စာစား',
      'ထမင်း',
      'အစားအသောက်',
      'အစား',
      'စားသောက်',
      'စားဖို',
      'ဟိုတယ်စာ',
    ],
  },

  // Transport & travel
  {
    icon: 'fuel',
    keywords: ['fuel', 'petrol', 'gasoline', 'gas station', 'ဆီဆိုင်', 'ဓာတ်ဆီ', 'ဒီဇယ်', 'ဆီဖြည့်'],
  },
  {
    icon: 'bus',
    keywords: ['bus', 'coach', 'ဘတ်စ်', 'ဘတ်စကား', 'အများပြည်သူသယ်ယူ'],
  },
  {
    icon: 'train',
    keywords: ['train', 'metro', 'subway', 'rail', 'mrt', 'ဘူတာ', 'ရထား', 'မီထရို'],
  },
  {
    icon: 'bike',
    keywords: ['bike', 'bicycle', 'cycling', 'scooter', 'motorcycle', 'motorbike', 'စက်ဘီး', 'မော်တော်ဆိုင်ကယ်', 'ဆိုင်ကယ်'],
  },
  {
    icon: 'truck',
    keywords: ['truck', 'moving', 'shipping', 'freight', 'ကုန်တင်', 'ထရပ်ကား'],
  },
  {
    icon: 'plane',
    keywords: ['flight', 'airport', 'plane', 'airfare', 'လေယာဉ်', 'လေဆိပ်', 'လက်မှတ်ပျံ'],
  },
  {
    icon: 'hotel',
    keywords: ['hotel', 'motel', 'lodging', 'airbnb', 'ဟိုတယ်', 'တည်းခို'],
  },
  {
    icon: 'luggage',
    keywords: ['travel', 'trip', 'vacation', 'holiday', 'tour', 'ခရီးသွား', 'ခရီးစဉ်', 'အပန်းဖြေ'],
  },
  {
    icon: 'car',
    keywords: [
      'transport',
      'taxi',
      'grab',
      'uber',
      'car',
      'ride',
      'parking',
      'toll',
      'ကား',
      'တက္ကစီ',
      'သွားလာရေး',
      'ယာဉ်',
    ],
  },

  // Home & utilities
  {
    icon: 'droplets',
    keywords: ['water', 'water bill', 'ရေဖိုး', 'ရေခွန်', 'ရေ'],
  },
  {
    icon: 'lightbulb',
    keywords: ['electric', 'electricity', 'power bill', 'မီးဖိုး', 'မီးခွန်', 'လျှပ်စစ်', 'ဓာတ်အား'],
  },
  {
    icon: 'wifi',
    keywords: ['internet', 'wifi', 'wi-fi', 'broadband', 'data plan', 'အင်တာနက်', 'ဝိုင်ဖိုင်'],
  },
  {
    icon: 'phone',
    keywords: [
      'phone',
      'mobile',
      'airtime',
      'topup',
      'top-up',
      'sim',
      'telecom',
      'ဖုန်းဘေလ်',
      'ဖုန်းခ',
      'ဖုန်း',
      'မိုဘိုင်း',
    ],
  },
  {
    icon: 'zap',
    keywords: [
      'utilities',
      'utility',
      'bills',
      'bill',
      'gas bill',
      'အသုံးအဆောင်ခ',
      'ဘေလ်',
      'အခွန်ဘေလ်',
    ],
  },
  {
    icon: 'home',
    keywords: [
      'rent',
      'house',
      'home',
      'apartment',
      'mortgage',
      'housing',
      'property',
      'အိမ်ငှားခ',
      'အိမ်',
      'အငှား',
      'တိုက်ခန်း',
      'အိမ်ရာ',
    ],
  },
  {
    icon: 'wrench',
    keywords: [
      'repair',
      'maintenance',
      'service',
      'fix',
      'plumbing',
      'ပြင်ဆင်',
      'ပြုပြင်',
      'ထိန်းသိမ်း',
    ],
  },
  {
    icon: 'hammer',
    keywords: ['renovation', 'construction', 'diy', 'tools', 'ပြင်ဆင်ရေး', 'ဆောက်လုပ်'],
  },

  // Shopping & personal
  {
    icon: 'shirt',
    keywords: [
      'clothes',
      'clothing',
      'fashion',
      'apparel',
      'shirt',
      'shoes',
      'အဝတ်အစား',
      'အဝတ်',
      'ဖက်ရှင်',
      'ဖိနပ်',
    ],
  },
  {
    icon: 'scissors',
    keywords: [
      'haircut',
      'salon',
      'barber',
      'grooming',
      'ဆံပင်ညှပ်',
      'ဆံပင်',
      'အလှပြင်',
    ],
  },
  {
    icon: 'sparkles',
    keywords: [
      'beauty',
      'cosmetics',
      'makeup',
      'skincare',
      'spa',
      'အလှကုန်',
      'အလှအပ',
      'အရေပြား',
    ],
  },
  {
    icon: 'store',
    keywords: ['market', 'supermarket', 'mall', 'retail', 'ဈေးဆိုင်', 'စူပါမားကတ်', 'စျေးဝယ်စင်တာ'],
  },
  {
    icon: 'package',
    keywords: ['delivery', 'parcel', 'shipping fee', 'online order', 'ပို့ဆောင်', 'ပါဆယ်'],
  },
  {
    icon: 'shopping-bag',
    keywords: [
      'shopping',
      'shop',
      'store',
      'purchase',
      'buy',
      'ဈေးဝယ်',
      'ဝယ်ယူ',
      'စျေးဝယ်',
    ],
  },

  // Health & fitness
  {
    icon: 'stethoscope',
    keywords: [
      'doctor',
      'hospital',
      'clinic',
      'checkup',
      'dental',
      'dentist',
      'ဆရာဝန်',
      'ဆေးရုံ',
      'ဆေးခန်း',
    ],
  },
  {
    icon: 'pill',
    keywords: [
      'pharmacy',
      'medicine',
      'medication',
      'drugs',
      'vitamins',
      'ဆေးဆိုင်',
      'ဆေးဝါး',
      'ဆေး',
    ],
  },
  {
    icon: 'dumbbell',
    keywords: [
      'gym',
      'fitness',
      'workout',
      'sport',
      'exercise',
      'yoga',
      'အားကစား',
      'ကြံ့ခိုင်',
      'ဂျင်',
    ],
  },
  {
    icon: 'heart',
    keywords: ['health', 'medical', 'healthcare', 'wellness', 'ကျန်းမာရေး', 'ဆေးကုသ'],
  },

  // Entertainment & hobbies
  {
    icon: 'gamepad',
    keywords: ['game', 'gaming', 'playstation', 'xbox', 'steam', 'ဂိမ်း', 'ဗီဒီယိုဂိမ်း'],
  },
  {
    icon: 'music',
    keywords: ['music', 'spotify', 'concert', 'သီချင်း', 'တေးဂီတ', 'ဖျော်ဖြေပွဲ'],
  },
  {
    icon: 'headphones',
    keywords: ['podcast', 'audiobook', 'streaming audio', 'နားကြပ်'],
  },
  {
    icon: 'tv',
    keywords: [
      'netflix',
      'youtube',
      'streaming',
      'subscription',
      'tv',
      'cable',
      'နက်ဖလစ်',
      'တီဗီ',
    ],
  },
  {
    icon: 'clapperboard',
    keywords: [
      'entertainment',
      'movie',
      'cinema',
      'film',
      'ရုပ်ရှင်',
      'ဖျော်ဖြေရေး',
      'ဇာတ်ကား',
    ],
  },
  {
    icon: 'camera',
    keywords: ['photo', 'photography', 'camera', 'ဓာတ်ပုံ', 'ကင်မရာ'],
  },
  {
    icon: 'palette',
    keywords: ['art', 'hobby', 'craft', 'drawing', 'အနုပညာ', 'ဝါသနာ'],
  },
  {
    icon: 'trophy',
    keywords: ['hobby club', 'competition', 'tournament', 'prize', 'ဆု', 'ပြိုင်ပွဲ'],
  },
  {
    icon: 'ticket',
    keywords: ['ticket', 'event', 'show', 'လက်မှတ်', 'ပွဲ'],
  },

  // Education
  {
    icon: 'book-open',
    keywords: ['book', 'books', 'reading', 'library', 'စာအုပ်', 'စာဖတ်'],
  },
  {
    icon: 'graduation-cap',
    keywords: [
      'education',
      'school',
      'course',
      'tuition',
      'university',
      'college',
      'class',
      'learning',
      'ပညာရေး',
      'ကျောင်း',
      'သင်တန်း',
      'စာသင်',
      'တက္ကသိုလ်',
    ],
  },

  // Work & income
  {
    icon: 'laptop',
    keywords: [
      'freelance',
      'contract',
      'client',
      'remote',
      'side hustle',
      'လွတ်လပ်သော',
      'အခမဲ့အလုပ်',
      'ဖရီးလန်စ်',
    ],
  },
  {
    icon: 'briefcase',
    keywords: [
      'salary',
      'job',
      'work',
      'office',
      'wage',
      'payroll',
      'employment',
      'လစာ',
      'အလုပ်',
      'ရုံး',
    ],
  },
  {
    icon: 'building',
    keywords: ['company', 'business income', 'corporate', 'ကုမ္ပဏီ', 'လုပ်ငန်းခွဲ'],
  },
  {
    icon: 'trending-up',
    keywords: [
      'business',
      'sales',
      'profit',
      'investment return',
      'စီးပွားရေး',
      'ရောင်းအား',
      'အမြတ်',
      'ရောင်း',
    ],
  },

  // Family, pets, giving
  {
    icon: 'baby',
    keywords: [
      'baby',
      'kid',
      'child',
      'kids',
      'children',
      'daycare',
      'ကလေး',
      'မွေးကင်းစ',
      'နို့စို့',
    ],
  },
  {
    icon: 'users',
    keywords: ['family', 'friends', 'social', 'မိသားစု', 'သူငယ်ချင်း'],
  },
  {
    icon: 'paw-print',
    keywords: ['pet', 'pets', 'dog', 'cat', 'vet', 'veterinary', 'အိမ်မွေးတိရစ္ဆာန်', 'ခွေး', 'ကြောင်'],
  },
  {
    icon: 'hand-heart',
    keywords: [
      'charity',
      'donation',
      'donate',
      'tithe',
      'offering',
      'အလှူ',
      'ကုသိုလ်',
      'ဒါန',
    ],
  },
  {
    icon: 'gift',
    keywords: ['gift', 'present', 'bonus', 'reward', 'လက်ဆောင်', 'ဘောနပ်စ်'],
  },

  // Money & finance
  {
    icon: 'hand-coins',
    keywords: [
      'cashback',
      'refund',
      'rebate',
      'interest',
      'dividend',
      'ပြန်အမ်း',
      'အတိုး',
      'ငွေပြန်',
    ],
  },
  {
    icon: 'piggy-bank',
    keywords: [
      'saving',
      'savings',
      'deposit',
      'emergency fund',
      'ချွေတာ',
      'စုဆောင်း',
      'ငွေစု',
    ],
  },
  {
    icon: 'landmark',
    keywords: ['bank', 'banking', 'atm', 'ဘဏ်', 'အေတီအမ်'],
  },
  {
    icon: 'credit-card',
    keywords: [
      'credit card',
      'card payment',
      'visa',
      'mastercard',
      'ခရက်ဒစ်ကတ်',
      'ကတ်',
    ],
  },
  {
    icon: 'coins',
    keywords: ['coins', 'change', 'tips', 'tip', 'အကြွေ', 'tip'],
  },
  {
    icon: 'wallet',
    keywords: ['wallet', 'cash', 'pocket money', 'အိတ်ထဲငွေ', 'ငွေသား', 'လက်ကျန်'],
  },
  {
    icon: 'banknote',
    keywords: [
      'income',
      'transfer',
      'money in',
      'earnings',
      'ဝင်ငွေ',
      'ငွေလွှဲ',
      'ရငွေ',
    ],
  },
  {
    icon: 'receipt',
    keywords: ['receipt', 'expense report', 'invoice', 'ဘောင်ချာ', 'ပြေစာ'],
  },
  {
    icon: 'shield',
    keywords: [
      'insurance',
      'premium',
      'coverage',
      'အာမခံ',
      'အာမခံကြေး',
    ],
  },
  {
    icon: 'umbrella',
    keywords: ['protection', 'life insurance', 'ကာကွယ်ရေး'],
  },
]

export function isCategoryIcon(value: string): value is CategoryIcon {
  return (CATEGORY_ICON_KEYS as readonly string[]).includes(value)
}

export function suggestCategoryIcon(name: string): CategoryIcon {
  const normalized = name.trim().toLowerCase()
  if (!normalized) return 'circle'

  let best: CategoryIcon | null = null
  let bestLen = 0

  for (const rule of SUGGEST_RULES) {
    for (const kw of rule.keywords) {
      const needle = kw.toLowerCase()
      if (!needle || !normalized.includes(needle)) continue
      // Prefer longer keyword matches (more specific).
      if (needle.length > bestLen) {
        best = rule.icon
        bestLen = needle.length
      }
    }
  }

  return best ?? 'circle'
}

export function CategoryIconView({
  name,
  size = 16,
  strokeWidth = 2,
  className,
}: {
  name: CategoryIcon
  size?: number
  strokeWidth?: number
  className?: string
}) {
  const Icon = CATEGORY_ICON_MAP[name] ?? Circle
  return <Icon size={size} strokeWidth={strokeWidth} className={className} />
}

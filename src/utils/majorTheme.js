import {
  Stethoscope,
  Scale,
  Landmark,
  Calculator,
  Wallet,
  Briefcase,
  GraduationCap,
  Globe,
  BookOpen,
  Cpu,
  FlaskConical,
  HeartPulse,
  Building2,
  Languages,
  Compass,
  Award,
} from 'lucide-react';

export const KHMER_OPTION_LETTERS = ['ក', 'ខ', 'គ', 'ឃ', 'ង', 'ច'];

export const MAJOR_ICON_MAP = {
  Stethoscope,
  Scale,
  Landmark,
  Calculator,
  Wallet,
  Briefcase,
  GraduationCap,
  Globe,
  BookOpen,
  Cpu,
  FlaskConical,
  HeartPulse,
  Building2,
  Languages,
  Compass,
  Award,
};

export const MAJOR_ICON_OPTIONS = [
  { key: 'Stethoscope', label: 'ពេទ្យ' },
  { key: 'Scale', label: 'ច្បាប់' },
  { key: 'Landmark', label: 'រដ្ឋបាល' },
  { key: 'Calculator', label: 'គណនេយ្យ' },
  { key: 'Wallet', label: 'ធនាគារ' },
  { key: 'Briefcase', label: 'គ្រប់គ្រង' },
  { key: 'GraduationCap', label: 'បាក់ឌុប' },
  { key: 'Globe', label: 'ចំណេះដឹងទូទៅ' },
  { key: 'BookOpen', label: 'សៀវភៅ' },
  { key: 'Cpu', label: 'បច្ចេកវិទ្យា' },
  { key: 'FlaskConical', label: 'វិទ្យាសាស្ត្រ' },
  { key: 'Languages', label: 'ភាសា' },
  { key: 'Building2', label: 'វិស្វកម្ម' },
  { key: 'Award', label: 'ប្រឡងជ្រើសរើស' },
];

export const MAJOR_COLOR_MAP = {
  rose: {
    bg: 'bg-rose-50',
    iconBg: 'bg-rose-100 text-rose-700',
    badge: 'bg-rose-100/80 text-rose-700 border-rose-200',
    borderHover: 'hover:border-rose-300',
    accent: 'from-rose-600 to-pink-600',
    ring: 'ring-rose-500/20',
    dot: 'bg-rose-500',
  },
  indigo: {
    bg: 'bg-indigo-50',
    iconBg: 'bg-indigo-100 text-indigo-700',
    badge: 'bg-indigo-100/80 text-indigo-700 border-indigo-200',
    borderHover: 'hover:border-indigo-300',
    accent: 'from-indigo-600 to-blue-700',
    ring: 'ring-indigo-500/20',
    dot: 'bg-indigo-500',
  },
  blue: {
    bg: 'bg-blue-50',
    iconBg: 'bg-blue-100 text-blue-700',
    badge: 'bg-blue-100/80 text-blue-700 border-blue-200',
    borderHover: 'hover:border-blue-300',
    accent: 'from-blue-600 to-sky-600',
    ring: 'ring-blue-500/20',
    dot: 'bg-blue-500',
  },
  emerald: {
    bg: 'bg-emerald-50',
    iconBg: 'bg-emerald-100 text-emerald-700',
    badge: 'bg-emerald-100/80 text-emerald-700 border-emerald-200',
    borderHover: 'hover:border-emerald-300',
    accent: 'from-emerald-600 to-teal-600',
    ring: 'ring-emerald-500/20',
    dot: 'bg-emerald-500',
  },
  amber: {
    bg: 'bg-amber-50',
    iconBg: 'bg-amber-100 text-amber-700',
    badge: 'bg-amber-100/80 text-amber-800 border-amber-200',
    borderHover: 'hover:border-amber-300',
    accent: 'from-amber-500 to-orange-600',
    ring: 'ring-amber-500/20',
    dot: 'bg-amber-500',
  },
  violet: {
    bg: 'bg-violet-50',
    iconBg: 'bg-violet-100 text-violet-700',
    badge: 'bg-violet-100/80 text-violet-700 border-violet-200',
    borderHover: 'hover:border-violet-300',
    accent: 'from-violet-600 to-purple-600',
    ring: 'ring-violet-500/20',
    dot: 'bg-violet-500',
  },
  teal: {
    bg: 'bg-teal-50',
    iconBg: 'bg-teal-100 text-teal-700',
    badge: 'bg-teal-100/80 text-teal-700 border-teal-200',
    borderHover: 'hover:border-teal-300',
    accent: 'from-teal-600 to-cyan-600',
    ring: 'ring-teal-500/20',
    dot: 'bg-teal-500',
  },
  sky: {
    bg: 'bg-sky-50',
    iconBg: 'bg-sky-100 text-sky-700',
    badge: 'bg-sky-100/80 text-sky-700 border-sky-200',
    borderHover: 'hover:border-sky-300',
    accent: 'from-sky-600 to-blue-600',
    ring: 'ring-sky-500/20',
    dot: 'bg-sky-500',
  },
};

export const MAJOR_COLOR_OPTIONS = [
  { key: 'blue', label: 'ខៀវ' },
  { key: 'indigo', label: 'ស្វាយខៀវ' },
  { key: 'rose', label: 'ក្រហមផ្កាឈូក' },
  { key: 'emerald', label: 'បៃតង' },
  { key: 'amber', label: 'មាស' },
  { key: 'violet', label: 'ស្វាយ' },
  { key: 'teal', label: 'បៃតងសមុទ្រ' },
  { key: 'sky', label: 'ផ្ទៃមេឃ' },
];

export function getMajorTheme(color) {
  return MAJOR_COLOR_MAP[color] || MAJOR_COLOR_MAP.blue;
}

export function getMajorIcon(iconName) {
  return MAJOR_ICON_MAP[iconName] || BookOpen;
}

import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import House from 'lucide-react-native/icons/house';
import Package from 'lucide-react-native/icons/package';
import Receipt from 'lucide-react-native/icons/receipt';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import ShoppingBag from 'lucide-react-native/icons/shopping-bag';
import Plus from 'lucide-react-native/icons/plus';
import Minus from 'lucide-react-native/icons/minus';
import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Check from 'lucide-react-native/icons/check';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleX from 'lucide-react-native/icons/circle-x';
import CircleAlert from 'lucide-react-native/icons/circle-alert';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Info from 'lucide-react-native/icons/info';
import TrendingUp from 'lucide-react-native/icons/trending-up';
import ChartPie from 'lucide-react-native/icons/chart-pie';
import FileText from 'lucide-react-native/icons/file-text';
import Download from 'lucide-react-native/icons/download';
import Share2 from 'lucide-react-native/icons/share-2';
import Pencil from 'lucide-react-native/icons/pencil';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Store from 'lucide-react-native/icons/store';
import Sun from 'lucide-react-native/icons/sun';
import Moon from 'lucide-react-native/icons/moon';
import Monitor from 'lucide-react-native/icons/monitor';
import Droplet from 'lucide-react-native/icons/droplet';
import Coffee from 'lucide-react-native/icons/coffee';
import Box from 'lucide-react-native/icons/box';
import Wallet from 'lucide-react-native/icons/wallet';
import Sparkles from 'lucide-react-native/icons/sparkles';
import PackageOpen from 'lucide-react-native/icons/package-open';
import ReceiptText from 'lucide-react-native/icons/receipt-text';
import Banknote from 'lucide-react-native/icons/banknote';
import History from 'lucide-react-native/icons/history';
import Layers from 'lucide-react-native/icons/layers';
import Settings2 from 'lucide-react-native/icons/settings-2';
import PhoneCall from 'lucide-react-native/icons/phone-call';
import Printer from 'lucide-react-native/icons/printer';
import ScanBarcode from 'lucide-react-native/icons/scan-barcode';
import Camera from 'lucide-react-native/icons/camera';
import Bell from 'lucide-react-native/icons/bell';
import UserRound from 'lucide-react-native/icons/user-round';
import LogOut from 'lucide-react-native/icons/log-out';
import KeyRound from 'lucide-react-native/icons/key-round';
import Users from 'lucide-react-native/icons/users';
import ChartColumn from 'lucide-react-native/icons/chart-column';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useColors } from '../../theme/ThemeProvider';

const icons = {
  'house': House, 'package': Package, 'receipt': Receipt, 'layout-grid': LayoutGrid, 'shopping-bag': ShoppingBag, 'plus': Plus, 'minus': Minus, 'search': Search, 'x': X, 'chevron-right': ChevronRight, 'chevron-left': ChevronLeft, 'chevron-down': ChevronDown, 'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, 'check': Check, 'circle-check': CircleCheck, 'circle-x': CircleX, 'circle-alert': CircleAlert, 'triangle-alert': TriangleAlert, 'info': Info, 'trending-up': TrendingUp, 'chart-pie': ChartPie, 'file-text': FileText, 'download': Download, 'share-2': Share2, 'pencil': Pencil, 'sliders-horizontal': SlidersHorizontal, 'smartphone': Smartphone, 'store': Store, 'sun': Sun, 'moon': Moon, 'monitor': Monitor, 'droplet': Droplet, 'coffee': Coffee, 'box': Box, 'wallet': Wallet, 'sparkles': Sparkles, 'package-open': PackageOpen, 'receipt-text': ReceiptText, 'banknote': Banknote, 'history': History, 'layers': Layers, 'settings-2': Settings2, 'phone-call': PhoneCall, 'printer': Printer, 'scan-barcode': ScanBarcode, 'camera': Camera, 'bell': Bell, 'user-round': UserRound, 'log-out': LogOut, 'key-round': KeyRound, 'users': Users, 'chart-column': ChartColumn, 'eye': Eye, 'eye-off': EyeOff
} satisfies Record<string, LucideIcon>;
export type IconName = keyof typeof icons;
// Paper components request MaterialCommunityIcons names; map the few we use onto Lucide.
const paperAliases: Record<string, IconName> = { magnify: 'search', close: 'x', 'chevron-down': 'chevron-down' };

export function Icon({ name, size = 22, color, strokeWidth = 2 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const colors = useColors();
  const Glyph = icons[name];
  return <Glyph size={size} color={color ?? colors.text} strokeWidth={strokeWidth} />;
}
/** Plugged into PaperProvider `settings.icon` so every Paper icon is a Lucide glyph. */
export function PaperIcon({ name, color, size }: { name: string; color?: string; size: number }) {
  const key = (paperAliases[name] ?? name) as IconName;
  return key in icons ? <Icon name={key} size={size} color={color} /> : null;
}

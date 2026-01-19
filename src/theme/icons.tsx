/**
 * 图标系统 - 使用 Lucide React Native
 * 统一导出所有图标，确保一致性
 */

import {
    Search,
    Settings,
    Calendar,
    Plus,
    Upload,
    Download,
    Bell,
    Trash2,
    MapPin,
    Clock,
    FileText,
    Palette,
    ChevronLeft,
    ChevronRight,
    X,
    Check,
    AlertCircle,
    Info,
    RefreshCw,
    Eye,
    EyeOff,
    Link,
    Rss,
    Edit3,
    MoreHorizontal,
} from 'lucide-react-native';

import { colors, iconSizes } from './tokens';

// 重新导出所有图标
export {
    Search as SearchIcon,
    Settings as SettingsIcon,
    Calendar as CalendarIcon,
    Plus as PlusIcon,
    Upload as UploadIcon,
    Download as DownloadIcon,
    Bell as BellIcon,
    Trash2 as TrashIcon,
    MapPin as LocationIcon,
    Clock as ClockIcon,
    FileText as NoteIcon,
    Palette as PaletteIcon,
    ChevronLeft as ChevronLeftIcon,
    ChevronRight as ChevronRightIcon,
    X as CloseIcon,
    Check as CheckIcon,
    AlertCircle as AlertIcon,
    Info as InfoIcon,
    RefreshCw as RefreshIcon,
    Eye as VisibleIcon,
    EyeOff as HiddenIcon,
    Link as LinkIcon,
    Rss as RssIcon,
    Edit3 as EditIcon,
    MoreHorizontal as MoreIcon,
};

// 默认图标属性
export const defaultIconProps = {
    size: iconSizes.md,
    color: colors.textSecondary,
    strokeWidth: 1.75,
};

// 图标颜色变体
export const iconColors = {
    primary: colors.textPrimary,
    secondary: colors.textSecondary,
    muted: colors.textMuted,
    accent: colors.accent,
    interactive: colors.interactive,
    error: colors.error,
    success: colors.success,
    white: '#FFFFFF',
};

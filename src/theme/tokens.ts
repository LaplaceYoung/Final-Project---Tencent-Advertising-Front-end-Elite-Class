/**
 * Design Tokens - "Ink & Paper" Theme
 * 灵感来自中国书法，温暖米白底色配合红色强调色
 */

// 颜色系统
export const colors = {
    // 背景色
    bgPrimary: '#FAFAF9',      // 温暖米白
    bgSurface: '#FFFFFF',       // 纯白卡片
    bgSurfaceHover: '#F5F5F4',  // 悬停状态
    bgMuted: '#F5F5F4',         // 次要背景

    // 文字颜色
    textPrimary: '#1C1917',     // 墨黑 - 标题
    textSecondary: '#57534E',   // 石墨灰 - 正文
    textTertiary: '#78716C',    // 浅灰 - 辅助文字
    textMuted: '#A8A29E',       // 更浅 - 占位符

    // 强调色
    accent: '#B91C1C',          // 朱红 - 农历/节日
    accentLight: '#DC2626',     // 浅红
    accentBg: '#FEF2F2',        // 红色背景

    // 交互色
    interactive: '#0F766E',     // 青绿 - 按钮/链接
    interactiveLight: '#14B8A6',
    interactiveBg: '#F0FDFA',

    // 边框
    border: '#E7E5E4',          // 石色边框
    borderLight: '#F5F5F4',
    borderFocus: '#0F766E',     // 焦点边框

    // 状态色
    success: '#15803D',
    successBg: '#F0FDF4',
    warning: '#B45309',
    warningBg: '#FFFBEB',
    error: '#B91C1C',
    errorBg: '#FEF2F2',
};

// 间距系统 (基于 4px)
export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 24,
    '3xl': 32,
    '4xl': 40,
    '5xl': 48,
};

// 圆角
export const radii = {
    none: 0,
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    '2xl': 20,
    full: 9999,
};

// 字体大小
export const fontSizes = {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
};

// 字重
export const fontWeights = {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
};

// 行高
export const lineHeights = {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
};

// 阴影
export const shadows = {
    none: {
        shadowColor: 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0,
        shadowRadius: 0,
        elevation: 0,
    },
    sm: {
        shadowColor: '#1C1917',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 2,
        elevation: 1,
    },
    md: {
        shadowColor: '#1C1917',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
    },
    lg: {
        shadowColor: '#1C1917',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
};

// 图标大小
export const iconSizes = {
    sm: 16,
    md: 20,
    lg: 24,
    xl: 28,
};

// 触控区域最小尺寸
export const touchTargetSize = 44;

// 动画时长
export const durations = {
    fast: 150,
    normal: 200,
    slow: 300,
};

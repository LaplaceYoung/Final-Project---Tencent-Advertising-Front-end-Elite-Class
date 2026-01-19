/**
 * 农历日期转换工具
 * 基于寿星公式实现公历农历互转
 */

import { LunarDate } from '../types/event';

// 农历数据表 (1900-2100年)
const LUNAR_INFO = [
    0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
    0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
    0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
    0x06566, 0x0d4a0, 0x0ea50, 0x16a95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
    0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
    0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
    0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
    0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
    0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
    0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
    0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
    0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
    0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
    0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
    0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
    0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06aa0, 0x1a6c4, 0x0aae0,
    0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
    0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
    0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
    0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
    0x0d520,
];

// 天干
const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
// 地支
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
// 生肖
const SHENG_XIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
// 农历月份
const LUNAR_MONTH = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
// 农历日期
const LUNAR_DAY = [
    '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

// 传统节日
const FESTIVALS: { [key: string]: string } = {
    '1-1': '春节',
    '1-15': '元宵节',
    '5-5': '端午节',
    '7-7': '七夕节',
    '7-15': '中元节',
    '8-15': '中秋节',
    '9-9': '重阳节',
    '12-8': '腊八节',
    '12-30': '除夕',
};

// 获取农历年份的总天数
const getLunarYearDays = (year: number): number => {
    let sum = 348;
    for (let i = 0x8000; i > 0x8; i >>= 1) {
        sum += (LUNAR_INFO[year - 1900] & i) ? 1 : 0;
    }
    return sum + getLeapDays(year);
};

// 获取闰月天数
const getLeapDays = (year: number): number => {
    if (getLeapMonth(year)) {
        return (LUNAR_INFO[year - 1900] & 0x10000) ? 30 : 29;
    }
    return 0;
};

// 获取闰月月份
const getLeapMonth = (year: number): number => {
    return LUNAR_INFO[year - 1900] & 0xf;
};

// 获取农历月份天数
const getLunarMonthDays = (year: number, month: number): number => {
    return (LUNAR_INFO[year - 1900] & (0x10000 >> month)) ? 30 : 29;
};

/**
 * 公历转农历
 */
export const solarToLunar = (date: Date): LunarDate => {
    const baseDate = new Date(1900, 0, 31);
    let offset = Math.floor((date.getTime() - baseDate.getTime()) / 86400000);

    // 计算年份
    let lunarYear = 1900;
    let temp = 0;
    for (let i = 1900; i < 2100 && offset > 0; i++) {
        temp = getLunarYearDays(i);
        offset -= temp;
        lunarYear++;
    }
    if (offset < 0) {
        offset += temp;
        lunarYear--;
    }

    // 计算月份
    const leapMonth = getLeapMonth(lunarYear);
    let isLeap = false;
    let lunarMonth = 1;

    for (let i = 1; i < 13 && offset > 0; i++) {
        // 闰月
        if (leapMonth > 0 && i === leapMonth + 1 && !isLeap) {
            --i;
            isLeap = true;
            temp = getLeapDays(lunarYear);
        } else {
            temp = getLunarMonthDays(lunarYear, i);
        }

        // 解除闰月
        if (isLeap && i === leapMonth + 1) {
            isLeap = false;
        }

        offset -= temp;
        if (!isLeap) lunarMonth++;
    }

    if (offset === 0 && leapMonth > 0 && lunarMonth === leapMonth + 1) {
        if (isLeap) {
            isLeap = false;
        } else {
            isLeap = true;
            --lunarMonth;
        }
    }
    if (offset < 0) {
        offset += temp;
        --lunarMonth;
    }

    const lunarDay = offset + 1;

    // 计算干支纪年
    const ganZhiYear = (lunarYear - 4) % 60;
    const yearName = `${TIAN_GAN[ganZhiYear % 10]}${DI_ZHI[ganZhiYear % 12]}年`;
    const zodiac = SHENG_XIAO[(lunarYear - 4) % 12];

    // 获取节日
    const festivalKey = `${lunarMonth}-${lunarDay}`;
    const festival = FESTIVALS[festivalKey];

    return {
        year: lunarYear,
        month: lunarMonth,
        day: lunarDay,
        isLeap,
        yearName: `${yearName} (${zodiac}年)`,
        monthName: isLeap ? `闰${LUNAR_MONTH[lunarMonth - 1]}` : LUNAR_MONTH[lunarMonth - 1],
        dayName: LUNAR_DAY[lunarDay - 1],
        festival,
    };
};

/**
 * 获取农历日期的完整显示文本
 */
export const getLunarDateText = (date: Date): string => {
    const lunar = solarToLunar(date);
    if (lunar.festival) {
        return lunar.festival;
    }
    if (lunar.day === 1) {
        return lunar.monthName;
    }
    return lunar.dayName;
};

/**
 * 获取农历完整信息
 */
export const getLunarFullInfo = (date: Date): string => {
    const lunar = solarToLunar(date);
    let info = `${lunar.yearName} ${lunar.monthName}${lunar.dayName}`;
    if (lunar.festival) {
        info += ` (${lunar.festival})`;
    }
    return info;
};

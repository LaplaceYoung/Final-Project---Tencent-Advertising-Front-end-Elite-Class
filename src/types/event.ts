/**
 * 日历事件类型定义 (遵循 RFC5545 规范)
 */

// 提醒类型
export interface Alarm {
    action: 'DISPLAY' | 'AUDIO';
    trigger: string; // ISO 8601 duration format, e.g., "-PT15M" (15分钟前)
    description?: string;
}

// 重复规则
export interface RecurrenceRule {
    freq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
    interval?: number;
    count?: number;
    until?: Date;
    byday?: string[];  // 如 ['MO', 'WE', 'FR']
    bymonthday?: number[];
}

// 主事件接口
export interface CalendarEvent {
    uid: string;          // 唯一标识符
    summary: string;      // 事件标题
    description?: string; // 事件描述
    location?: string;    // 地点
    dtstart: string;      // 开始时间 (ISO 8601)
    dtend?: string;       // 结束时间 (ISO 8601)
    allDay?: boolean;     // 是否全天事件
    rrule?: RecurrenceRule; // 重复规则
    alarms?: Alarm[];     // 提醒列表
    categories?: string[]; // 分类标签
    color?: string;       // 显示颜色
    subscriptionId?: string; // 订阅源ID (有此字段则为只读事件)
    created: string;      // 创建时间
    lastModified: string; // 最后修改时间
}

// 农历日期
export interface LunarDate {
    year: number;
    month: number;
    day: number;
    isLeap: boolean;      // 是否闰月
    yearName: string;     // 年份名称 (如 "甲子年")
    monthName: string;    // 月份名称 (如 "正月")
    dayName: string;      // 日期名称 (如 "初一")
    festival?: string;    // 节日
    solarTerm?: string;   // 节气
}

// 日历订阅
export interface CalendarSubscription {
    id: string;
    name: string;
    url: string;
    color: string;
    enabled: boolean;
    lastSync?: string;
}

// 日期标记 (用于日历组件)
export interface DateMarking {
    selected?: boolean;
    marked?: boolean;
    dotColor?: string;
    dots?: Array<{ key: string; color: string }>;
    activeOpacity?: number;
    selectedColor?: string;
}

export type MarkedDates = {
    [date: string]: DateMarking;
};

// 视图类型
export type ViewType = 'month' | 'week' | 'day';

// 表单数据
export interface EventFormData {
    summary: string;
    description: string;
    location: string;
    startDate: Date;
    endDate: Date;
    allDay: boolean;
    reminder: string; // 提醒时间选项
    color: string;
}

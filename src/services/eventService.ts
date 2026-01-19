/**
 * 事件服务 - CRUD 操作
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { CalendarEvent, MarkedDates } from '../types/event';
import { format, parseISO, isSameDay } from 'date-fns';

const EVENTS_KEY = '@calendar_events';

// 获取所有事件
export const getAllEvents = async (): Promise<CalendarEvent[]> => {
    try {
        const data = await AsyncStorage.getItem(EVENTS_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('获取事件失败:', error);
        return [];
    }
};

// 保存所有事件
const saveEvents = async (events: CalendarEvent[]): Promise<void> => {
    try {
        await AsyncStorage.setItem(EVENTS_KEY, JSON.stringify(events));
    } catch (error) {
        console.error('保存事件失败:', error);
        throw error;
    }
};

// 创建事件
export const createEvent = async (
    eventData: Omit<CalendarEvent, 'uid' | 'created' | 'lastModified'>
): Promise<CalendarEvent> => {
    const now = new Date().toISOString();
    const newEvent: CalendarEvent = {
        ...eventData,
        uid: uuidv4(),
        created: now,
        lastModified: now,
    };

    const events = await getAllEvents();
    events.push(newEvent);
    await saveEvents(events);

    return newEvent;
};

// 更新事件
export const updateEvent = async (
    uid: string,
    updates: Partial<CalendarEvent>
): Promise<CalendarEvent | null> => {
    const events = await getAllEvents();
    const index = events.findIndex((e) => e.uid === uid);

    if (index === -1) {
        console.error('事件不存在:', uid);
        return null;
    }

    events[index] = {
        ...events[index],
        ...updates,
        lastModified: new Date().toISOString(),
    };

    await saveEvents(events);
    return events[index];
};

// 删除事件
export const deleteEvent = async (uid: string): Promise<boolean> => {
    const events = await getAllEvents();
    const filtered = events.filter((e) => e.uid !== uid);

    if (filtered.length === events.length) {
        return false; // 未找到事件
    }

    await saveEvents(filtered);
    return true;
};

// 根据 UID 获取事件
export const getEventById = async (uid: string): Promise<CalendarEvent | null> => {
    const events = await getAllEvents();
    return events.find((e) => e.uid === uid) || null;
};

// 获取指定日期的事件
export const getEventsByDate = async (dateStr: string): Promise<CalendarEvent[]> => {
    const events = await getAllEvents();
    const targetDate = parseISO(dateStr);

    return events.filter((event) => {
        const eventStart = parseISO(event.dtstart);
        return isSameDay(eventStart, targetDate);
    });
};

// 获取日期范围内的事件
export const getEventsByDateRange = async (
    startDate: string,
    endDate: string
): Promise<CalendarEvent[]> => {
    const events = await getAllEvents();
    const start = parseISO(startDate);
    const end = parseISO(endDate);

    return events.filter((event) => {
        const eventStart = parseISO(event.dtstart);
        return eventStart >= start && eventStart <= end;
    });
};

// 生成日历标记数据
export const generateMarkedDates = async (): Promise<MarkedDates> => {
    const events = await getAllEvents();
    const marked: MarkedDates = {};

    events.forEach((event) => {
        const dateKey = format(parseISO(event.dtstart), 'yyyy-MM-dd');

        if (!marked[dateKey]) {
            marked[dateKey] = {
                marked: true,
                dots: [],
            };
        }

        marked[dateKey].dots = marked[dateKey].dots || [];
        marked[dateKey].dots.push({
            key: event.uid,
            color: event.color || '#2196F3',
        });
    });

    return marked;
};

// 清除所有事件 (用于测试)
export const clearAllEvents = async (): Promise<void> => {
    await AsyncStorage.removeItem(EVENTS_KEY);
};

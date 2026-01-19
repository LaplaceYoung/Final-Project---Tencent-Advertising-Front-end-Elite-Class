/**
 * 通知服务 - 日程提醒
 */

import * as Notifications from 'expo-notifications';
import { CalendarEvent } from '../types/event';
import { parseISO, subMinutes, subHours, subDays } from 'date-fns';

// 配置通知行为
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

// 请求通知权限
export const requestNotificationPermission = async (): Promise<boolean> => {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    return finalStatus === 'granted';
};

// 提醒选项映射
export const REMINDER_OPTIONS = [
    { label: '无提醒', value: 'none' },
    { label: '事件发生时', value: '0' },
    { label: '5分钟前', value: '5' },
    { label: '15分钟前', value: '15' },
    { label: '30分钟前', value: '30' },
    { label: '1小时前', value: '60' },
    { label: '2小时前', value: '120' },
    { label: '1天前', value: '1440' },
];

// 计算提醒触发时间
const calculateTriggerTime = (eventTime: Date, reminderMinutes: string): Date | null => {
    if (reminderMinutes === 'none') return null;

    const minutes = parseInt(reminderMinutes, 10);
    if (isNaN(minutes)) return null;

    if (minutes < 60) {
        return subMinutes(eventTime, minutes);
    } else if (minutes < 1440) {
        return subHours(eventTime, minutes / 60);
    } else {
        return subDays(eventTime, minutes / 1440);
    }
};

// 调度通知
export const scheduleNotification = async (
    event: CalendarEvent,
    reminderMinutes: string
): Promise<string | null> => {
    if (reminderMinutes === 'none') return null;

    const eventTime = parseISO(event.dtstart);
    const triggerTime = calculateTriggerTime(eventTime, reminderMinutes);

    if (!triggerTime || triggerTime <= new Date()) {
        console.log('提醒时间已过，跳过调度');
        return null;
    }

    try {
        // 计算触发时间（从当前时间到触发时间的秒数）
        const secondsUntilTrigger = Math.floor((triggerTime.getTime() - Date.now()) / 1000);

        if (secondsUntilTrigger <= 0) {
            console.log('提醒时间已过，跳过调度');
            return null;
        }

        const identifier = await Notifications.scheduleNotificationAsync({
            content: {
                title: '📅 日程提醒',
                body: event.summary,
                data: { eventId: event.uid },
                sound: true,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: secondsUntilTrigger,
            },
        });

        console.log('通知已调度:', identifier);
        return identifier;
    } catch (error) {
        console.error('调度通知失败:', error);
        return null;
    }
};

// 取消通知
export const cancelNotification = async (identifier: string): Promise<void> => {
    try {
        await Notifications.cancelScheduledNotificationAsync(identifier);
        console.log('通知已取消:', identifier);
    } catch (error) {
        console.error('取消通知失败:', error);
    }
};

// 取消所有通知
export const cancelAllNotifications = async (): Promise<void> => {
    await Notifications.cancelAllScheduledNotificationsAsync();
};

// 获取所有已调度的通知
export const getScheduledNotifications = async () => {
    return await Notifications.getAllScheduledNotificationsAsync();
};

// 添加通知响应监听器
export const addNotificationResponseListener = (
    callback: (response: Notifications.NotificationResponse) => void
) => {
    return Notifications.addNotificationResponseReceivedListener(callback);
};

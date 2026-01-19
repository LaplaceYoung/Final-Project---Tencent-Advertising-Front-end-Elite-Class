/**
 * 日历订阅服务
 * 管理外部 iCalendar 订阅源
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { CalendarSubscription, CalendarEvent } from '../types/event';
import { parseICS } from '../utils/icalParser';
import { createEvent, getAllEvents, deleteEvent, updateEvent } from './eventService';
import { format } from 'date-fns';

const SUBSCRIPTION_STORAGE_KEY = 'calendar_subscriptions';

// 获取所有订阅
export const getSubscriptions = async (): Promise<CalendarSubscription[]> => {
    try {
        const jsonValue = await AsyncStorage.getItem(SUBSCRIPTION_STORAGE_KEY);
        return jsonValue != null ? JSON.parse(jsonValue) : [];
    } catch (e) {
        console.error('获取订阅失败', e);
        return [];
    }
};

// 保存订阅列表
const saveSubscriptions = async (subscriptions: CalendarSubscription[]) => {
    try {
        await AsyncStorage.setItem(SUBSCRIPTION_STORAGE_KEY, JSON.stringify(subscriptions));
    } catch (e) {
        console.error('保存订阅失败', e);
    }
};

// 添加订阅
export const addSubscription = async (
    url: string,
    name: string,
    color: string
): Promise<CalendarSubscription> => {
    const id = Date.now().toString();
    const subscription: CalendarSubscription = {
        id,
        name,
        url,
        color,
        enabled: true,
        lastSync: new Date().toISOString(),
    };

    // 保存元数据
    const subscriptions = await getSubscriptions();
    subscriptions.push(subscription);
    await saveSubscriptions(subscriptions);

    // 立即同步
    await syncSubscription(subscription);

    return subscription;
};

// 移除订阅
export const removeSubscription = async (id: string): Promise<void> => {
    // 1. 删除相关事件
    const allEvents = await getAllEvents();
    const subscriptionEvents = allEvents.filter(e => e.subscriptionId === id);

    for (const event of subscriptionEvents) {
        await deleteEvent(event.uid);
    }

    // 2. 删除订阅元数据
    const subscriptions = await getSubscriptions();
    const updated = subscriptions.filter(s => s.id !== id);
    await saveSubscriptions(updated);
};

// 同步单个订阅
export const syncSubscription = async (subscription: CalendarSubscription): Promise<void> => {
    console.log(`正在同步订阅: ${subscription.name} (${subscription.url})`);

    try {
        let icsContent = '';

        // 简单判断是网络 URL 还是本地文件 (用于测试)
        if (subscription.url.startsWith('http')) {
            // 注意：fetch 可能受 CORS 限制，但在 React Native Native 环境通常没问题
            // Web 环境可能需要代理
            const response = await fetch(subscription.url);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            icsContent = await response.text();
        } else if (subscription.url.startsWith('file://')) {
            icsContent = await FileSystem.readAsStringAsync(subscription.url);
        } else {
            // 尝试作为文本处理或报错
            throw new Error('不支持的 URL 格式');
        }

        const events = parseICS(icsContent);

        // 1. 获取旧事件并删除 (全量替换策略)
        // 优化点：可以做 Diff 更新，这里采用简单策略：清除该订阅所有旧事件，重新插入
        const allEvents = await getAllEvents();
        const oldEvents = allEvents.filter(e => e.subscriptionId === subscription.id);

        // 批量删除旧事件 (需要优化 eventService 支持批量操作，这里循环调用)
        // 也可以直接操作 AsyncStorage 以提高性能，但为了安全走 Service
        const deletePromises = oldEvents.map(e => deleteEvent(e.uid));
        await Promise.all(deletePromises);

        // 2. 插入新事件
        const createPromises = events.map(event => {
            // 确保没有 uid 冲突，重新生成或使用 ICS 中的 UID (最好保留 ICS UID 以便未来增量更新)
            // 这里我们强行覆盖一些属性
            return createEvent({
                ...event,
                uid: `${subscription.id}_${event.uid}`, // 加上前缀防止与其他日历冲突
                subscriptionId: subscription.id,
                color: subscription.color, // 使用订阅源颜色
            });
        });

        await Promise.all(createPromises);

        // 3. 更新同步时间
        const subscriptions = await getSubscriptions();
        const index = subscriptions.findIndex(s => s.id === subscription.id);
        if (index !== -1) {
            subscriptions[index].lastSync = new Date().toISOString();
            await saveSubscriptions(subscriptions);
        }

        console.log(`同步完成: ${subscription.name}, 更新了 ${events.length} 个事件`);

    } catch (error) {
        console.error(`同步订阅失败 [${subscription.name}]:`, error);
        throw error;
    }
};

// 同步所有订阅
export const syncAllSubscriptions = async (): Promise<void> => {
    const subscriptions = await getSubscriptions();
    const promises = subscriptions
        .filter(s => s.enabled)
        .map(s => syncSubscription(s));

    await Promise.allSettled(promises);
};

// 切换订阅状态
export const toggleSubscription = async (id: string, enabled: boolean): Promise<void> => {
    const subscriptions = await getSubscriptions();
    const index = subscriptions.findIndex(s => s.id === id);
    if (index !== -1) {
        subscriptions[index].enabled = enabled;
        await saveSubscriptions(subscriptions);

        if (enabled) {
            await syncSubscription(subscriptions[index]);
        } else {
            // 如果禁用，删除相关事件
            const allEvents = await getAllEvents();
            const eventsToRemove = allEvents.filter(e => e.subscriptionId === id);
            await Promise.all(eventsToRemove.map(e => deleteEvent(e.uid)));
        }
    }
};

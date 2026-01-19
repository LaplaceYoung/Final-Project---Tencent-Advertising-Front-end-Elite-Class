/**
 * iCalendar (RFC5545) 解析与生成工具
 */

import { CalendarEvent, Alarm } from '../types/event';
import { format, parseISO } from 'date-fns';

// iCalendar 日期格式
const formatICalDate = (date: Date, allDay = false): string => {
    if (allDay) {
        return format(date, "yyyyMMdd");
    }
    return format(date, "yyyyMMdd'T'HHmmss'Z'");
};

// 解析 iCalendar 日期
const parseICalDate = (dateStr: string): Date => {
    // 格式: YYYYMMDDTHHMMSSZ 或 YYYYMMDD
    const year = parseInt(dateStr.slice(0, 4), 10);
    const month = parseInt(dateStr.slice(4, 6), 10) - 1;
    const day = parseInt(dateStr.slice(6, 8), 10);

    if (dateStr.length === 8) {
        return new Date(year, month, day);
    }

    const hour = parseInt(dateStr.slice(9, 11), 10);
    const minute = parseInt(dateStr.slice(11, 13), 10);
    const second = parseInt(dateStr.slice(13, 15), 10);

    return new Date(Date.UTC(year, month, day, hour, minute, second));
};

/**
 * 将事件转换为 iCalendar 格式
 */
export const eventToICS = (event: CalendarEvent): string => {
    const lines: string[] = [
        'BEGIN:VEVENT',
        `UID:${event.uid}`,
        `DTSTAMP:${formatICalDate(new Date())}`,
        `DTSTART:${formatICalDate(parseISO(event.dtstart), event.allDay)}`,
    ];

    if (event.dtend) {
        lines.push(`DTEND:${formatICalDate(parseISO(event.dtend), event.allDay)}`);
    }

    lines.push(`SUMMARY:${escapeICalText(event.summary)}`);

    if (event.description) {
        lines.push(`DESCRIPTION:${escapeICalText(event.description)}`);
    }

    if (event.location) {
        lines.push(`LOCATION:${escapeICalText(event.location)}`);
    }

    if (event.categories && event.categories.length > 0) {
        lines.push(`CATEGORIES:${event.categories.join(',')}`);
    }

    // 提醒
    if (event.alarms) {
        event.alarms.forEach((alarm) => {
            lines.push('BEGIN:VALARM');
            lines.push(`ACTION:${alarm.action}`);
            lines.push(`TRIGGER:${alarm.trigger}`);
            if (alarm.description) {
                lines.push(`DESCRIPTION:${escapeICalText(alarm.description)}`);
            }
            lines.push('END:VALARM');
        });
    }

    lines.push('END:VEVENT');

    return lines.join('\r\n');
};

/**
 * 生成完整的 iCalendar 文件内容
 */
export const generateICS = (events: CalendarEvent[]): string => {
    const header = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//TencentCalendar//CalendarApp//CN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
    ].join('\r\n');

    const eventStrings = events.map(eventToICS).join('\r\n');

    const footer = 'END:VCALENDAR';

    return `${header}\r\n${eventStrings}\r\n${footer}`;
};

/**
 * 解析 iCalendar 文件内容
 */
export const parseICS = (icsContent: string): CalendarEvent[] => {
    const events: CalendarEvent[] = [];
    const lines = icsContent.split(/\r?\n/);

    let currentEvent: Partial<CalendarEvent> | null = null;
    let currentAlarm: Partial<Alarm> | null = null;
    let inAlarm = false;

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];

        // 处理折行 (以空格或制表符开头的行是上一行的延续)
        while (i + 1 < lines.length && (lines[i + 1].startsWith(' ') || lines[i + 1].startsWith('\t'))) {
            line += lines[i + 1].slice(1);
            i++;
        }

        const colonIndex = line.indexOf(':');
        if (colonIndex === -1) continue;

        const key = line.slice(0, colonIndex).split(';')[0]; // 忽略参数
        const value = line.slice(colonIndex + 1);

        if (key === 'BEGIN' && value === 'VEVENT') {
            currentEvent = {
                created: new Date().toISOString(),
                lastModified: new Date().toISOString(),
            };
            continue;
        }

        if (key === 'END' && value === 'VEVENT' && currentEvent) {
            if (currentEvent.uid && currentEvent.summary && currentEvent.dtstart) {
                events.push(currentEvent as CalendarEvent);
            }
            currentEvent = null;
            continue;
        }

        if (key === 'BEGIN' && value === 'VALARM') {
            inAlarm = true;
            currentAlarm = {};
            continue;
        }

        if (key === 'END' && value === 'VALARM' && currentAlarm && currentEvent) {
            if (!currentEvent.alarms) currentEvent.alarms = [];
            if (currentAlarm.action && currentAlarm.trigger) {
                currentEvent.alarms.push(currentAlarm as Alarm);
            }
            currentAlarm = null;
            inAlarm = false;
            continue;
        }

        if (inAlarm && currentAlarm) {
            switch (key) {
                case 'ACTION':
                    currentAlarm.action = value as 'DISPLAY' | 'AUDIO';
                    break;
                case 'TRIGGER':
                    currentAlarm.trigger = value;
                    break;
                case 'DESCRIPTION':
                    currentAlarm.description = unescapeICalText(value);
                    break;
            }
        } else if (currentEvent) {
            switch (key) {
                case 'UID':
                    currentEvent.uid = value;
                    break;
                case 'SUMMARY':
                    currentEvent.summary = unescapeICalText(value);
                    break;
                case 'DESCRIPTION':
                    currentEvent.description = unescapeICalText(value);
                    break;
                case 'LOCATION':
                    currentEvent.location = unescapeICalText(value);
                    break;
                case 'DTSTART':
                    currentEvent.dtstart = parseICalDate(value).toISOString();
                    currentEvent.allDay = value.length === 8;
                    break;
                case 'DTEND':
                    currentEvent.dtend = parseICalDate(value).toISOString();
                    break;
                case 'CATEGORIES':
                    currentEvent.categories = value.split(',');
                    break;
            }
        }
    }

    return events;
};

// 转义 iCalendar 文本中的特殊字符
const escapeICalText = (text: string): string => {
    return text
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\n/g, '\\n');
};

// 反转义 iCalendar 文本
const unescapeICalText = (text: string): string => {
    return text
        .replace(/\\n/g, '\n')
        .replace(/\\,/g, ',')
        .replace(/\\;/g, ';')
        .replace(/\\\\/g, '\\');
};

/**
 * 导出事件到 .ics 文件
 */
export const exportToICS = (events: CalendarEvent[]): string => {
    return generateICS(events);
};

/**
 * 从 .ics 内容导入事件
 */
export const importFromICS = (icsContent: string): CalendarEvent[] => {
    return parseICS(icsContent);
};

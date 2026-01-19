/**
 * 日程表单组件 - Ink & Paper 设计系统
 * SVG 图标，专业排版
 */

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Switch,
    Platform,
    KeyboardAvoidingView,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CalendarEvent } from '../types/event';
import { createEvent, updateEvent } from '../services/eventService';
import { scheduleNotification, REMINDER_OPTIONS } from '../services/notificationService';
import { parseISO, format, addHours } from 'date-fns';

// 导入设计系统
import { colors, spacing, radii, fontSizes, fontWeights, shadows, iconSizes } from '../theme/tokens';
import { ClockIcon, BellIcon, LocationIcon, PaletteIcon, NoteIcon, CheckIcon } from '../theme/icons';

interface EventFormProps {
    event?: CalendarEvent | null;
    selectedDate: string;
    onClose: () => void;
    onSave: () => void;
}

const COLOR_OPTIONS = [
    '#0F766E', // Teal (primary)
    '#B91C1C', // Red (accent)
    '#10B981', // Emerald
    '#F59E0B', // Amber
    '#8B5CF6', // Violet
    '#3B82F6', // Blue
    '#EC4899', // Pink
    '#64748B', // Slate
];

const EventForm: React.FC<EventFormProps> = ({ event, selectedDate, onClose, onSave }) => {
    const isEditing = !!event;

    const [summary, setSummary] = useState('');
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const [startDate, setStartDate] = useState(new Date());
    const [endDate, setEndDate] = useState(addHours(new Date(), 1));
    const [allDay, setAllDay] = useState(false);
    const [reminder, setReminder] = useState('15');
    const [color, setColor] = useState(colors.interactive);

    const [showStartPicker, setShowStartPicker] = useState(false);
    const [showEndPicker, setShowEndPicker] = useState(false);
    const [showStartTimePicker, setShowStartTimePicker] = useState(false);
    const [showEndTimePicker, setShowEndTimePicker] = useState(false);
    const [showReminderPicker, setShowReminderPicker] = useState(false);

    useEffect(() => {
        if (event) {
            setSummary(event.summary);
            setDescription(event.description || '');
            setLocation(event.location || '');
            setStartDate(parseISO(event.dtstart));
            setEndDate(event.dtend ? parseISO(event.dtend) : addHours(parseISO(event.dtstart), 1));
            setAllDay(event.allDay || false);
            setColor(event.color || colors.interactive);
            if (event.alarms?.length) {
                const trigger = event.alarms[0].trigger;
                const minutes = parseTriggerToMinutes(trigger);
                setReminder(minutes.toString());
            }
        } else {
            const date = parseISO(selectedDate);
            const now = new Date();
            date.setHours(now.getHours() + 1, 0, 0, 0);
            setStartDate(date);
            setEndDate(addHours(date, 1));
        }
    }, [event, selectedDate]);

    const parseTriggerToMinutes = (trigger: string): number => {
        const match = trigger.match(/-PT?(\d+)([MHDS])/);
        if (!match) return 15;
        const value = parseInt(match[1], 10);
        const unit = match[2];
        switch (unit) {
            case 'M': return value;
            case 'H': return value * 60;
            case 'D': return value * 1440;
            default: return 15;
        }
    };

    const minutesToTrigger = (minutes: number): string => {
        if (minutes === 0) return 'PT0M';
        if (minutes < 60) return `-PT${minutes}M`;
        if (minutes < 1440) return `-PT${minutes / 60}H`;
        return `-P${minutes / 1440}D`;
    };

    const handleSave = async () => {
        if (!summary.trim()) {
            alert('请输入日程标题');
            return;
        }

        const eventData = {
            summary: summary.trim(),
            description: description.trim() || undefined,
            location: location.trim() || undefined,
            dtstart: startDate.toISOString(),
            dtend: endDate.toISOString(),
            allDay,
            color,
            alarms: reminder !== 'none'
                ? [{ action: 'DISPLAY' as const, trigger: minutesToTrigger(parseInt(reminder, 10)) }]
                : undefined,
        };

        try {
            let savedEvent: CalendarEvent;
            if (isEditing && event) {
                const updated = await updateEvent(event.uid, eventData);
                if (!updated) return alert('更新失败');
                savedEvent = updated;
            } else {
                savedEvent = await createEvent(eventData);
            }
            if (reminder !== 'none') {
                await scheduleNotification(savedEvent, reminder);
            }
            onSave();
        } catch (error) {
            console.error('保存失败:', error);
            alert('保存失败，请重试');
        }
    };

    const onDateChange = (type: 'start' | 'end', mode: 'date' | 'time', _event: any, date?: Date) => {
        if (type === 'start') {
            mode === 'date' ? setShowStartPicker(false) : setShowStartTimePicker(false);
            if (date) {
                const newDate = new Date(startDate);
                mode === 'date'
                    ? newDate.setFullYear(date.getFullYear(), date.getMonth(), date.getDate())
                    : newDate.setHours(date.getHours(), date.getMinutes());
                setStartDate(newDate);
                if (newDate > endDate) setEndDate(addHours(newDate, 1));
            }
        } else {
            mode === 'date' ? setShowEndPicker(false) : setShowEndTimePicker(false);
            if (date) {
                const newDate = new Date(endDate);
                mode === 'date'
                    ? newDate.setFullYear(date.getFullYear(), date.getMonth(), date.getDate())
                    : newDate.setHours(date.getHours(), date.getMinutes());
                if (newDate >= startDate) setEndDate(newDate);
            }
        }
    };

    const getReminderLabel = () => REMINDER_OPTIONS.find((o) => o.value === reminder)?.label || '15分钟前';

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={onClose} style={styles.headerButton}>
                    <Text style={styles.cancelButton}>取消</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{isEditing ? '编辑日程' : '新建日程'}</Text>
                <TouchableOpacity onPress={handleSave} style={styles.headerButton}>
                    <Text style={styles.saveButton}>保存</Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* 标题输入 */}
                <View style={styles.card}>
                    <TextInput
                        style={styles.titleInput}
                        placeholder="日程标题"
                        placeholderTextColor={colors.textMuted}
                        value={summary}
                        onChangeText={setSummary}
                        autoFocus={!isEditing}
                    />
                </View>

                {/* 时间设置 */}
                <View style={styles.card}>
                    <View style={[styles.row, styles.borderBottom]}>
                        <View style={styles.rowLabel}>
                            <ClockIcon size={iconSizes.md} color={colors.textSecondary} strokeWidth={1.75} />
                            <Text style={styles.label}>全天</Text>
                        </View>
                        <Switch
                            value={allDay}
                            onValueChange={setAllDay}
                            trackColor={{ false: colors.border, true: colors.interactiveLight }}
                            thumbColor={allDay ? colors.interactive : '#fff'}
                        />
                    </View>

                    <TouchableOpacity style={[styles.row, styles.borderBottom]} onPress={() => setShowStartPicker(true)}>
                        <Text style={styles.labelIndent}>开始</Text>
                        <View style={styles.dateTimeValue}>
                            <Text style={styles.dateText}>{format(startDate, 'M月d日 EEE')}</Text>
                            {!allDay && (
                                <TouchableOpacity style={styles.timeTag} onPress={() => setShowStartTimePicker(true)}>
                                    <Text style={styles.timeText}>{format(startDate, 'HH:mm')}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.row} onPress={() => setShowEndPicker(true)}>
                        <Text style={styles.labelIndent}>结束</Text>
                        <View style={styles.dateTimeValue}>
                            <Text style={styles.dateText}>{format(endDate, 'M月d日 EEE')}</Text>
                            {!allDay && (
                                <TouchableOpacity style={styles.timeTag} onPress={() => setShowEndTimePicker(true)}>
                                    <Text style={styles.timeText}>{format(endDate, 'HH:mm')}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </TouchableOpacity>
                </View>

                {/* 提醒与地点 */}
                <View style={styles.card}>
                    <TouchableOpacity style={[styles.row, styles.borderBottom]} onPress={() => setShowReminderPicker(!showReminderPicker)}>
                        <View style={styles.rowLabel}>
                            <BellIcon size={iconSizes.md} color={colors.textSecondary} strokeWidth={1.75} />
                            <Text style={styles.label}>提醒</Text>
                        </View>
                        <Text style={styles.valueText}>{getReminderLabel()}</Text>
                    </TouchableOpacity>

                    {showReminderPicker && (
                        <View style={styles.pickerContainer}>
                            {REMINDER_OPTIONS.map((option) => (
                                <TouchableOpacity
                                    key={option.value}
                                    style={[styles.pickerOption, reminder === option.value && styles.pickerOptionActive]}
                                    onPress={() => { setReminder(option.value); setShowReminderPicker(false); }}
                                >
                                    <Text style={[styles.pickerOptionText, reminder === option.value && styles.pickerOptionTextActive]}>
                                        {option.label}
                                    </Text>
                                    {reminder === option.value && <CheckIcon size={iconSizes.sm} color={colors.interactive} strokeWidth={2} />}
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}

                    <View style={styles.row}>
                        <View style={styles.rowLabel}>
                            <LocationIcon size={iconSizes.md} color={colors.textSecondary} strokeWidth={1.75} />
                            <Text style={styles.label}>地点</Text>
                        </View>
                        <TextInput
                            style={styles.input}
                            placeholder="添加地点"
                            placeholderTextColor={colors.textMuted}
                            value={location}
                            onChangeText={setLocation}
                        />
                    </View>
                </View>

                {/* 颜色选择 */}
                <View style={styles.card}>
                    <View style={[styles.row, { paddingVertical: spacing.md }]}>
                        <View style={styles.rowLabel}>
                            <PaletteIcon size={iconSizes.md} color={colors.textSecondary} strokeWidth={1.75} />
                            <Text style={styles.label}>颜色</Text>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.colorScroll}>
                            {COLOR_OPTIONS.map((c) => (
                                <TouchableOpacity
                                    key={c}
                                    style={[styles.colorOption, { backgroundColor: c }, color === c && styles.colorOptionSelected]}
                                    onPress={() => setColor(c)}
                                >
                                    {color === c && <View style={styles.colorSelectedDot} />}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </View>

                {/* 备注 */}
                <View style={styles.card}>
                    <View style={styles.rowLabel}>
                        <NoteIcon size={iconSizes.md} color={colors.textSecondary} strokeWidth={1.75} />
                        <Text style={styles.label}>备注</Text>
                    </View>
                    <TextInput
                        style={styles.textArea}
                        placeholder="添加备注..."
                        placeholderTextColor={colors.textMuted}
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        textAlignVertical="top"
                    />
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>

            {/* DateTime Pickers */}
            {showStartPicker && (
                <DateTimePicker value={startDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={(e, d) => onDateChange('start', 'date', e, d)} />
            )}
            {showStartTimePicker && (
                <DateTimePicker value={startDate} mode="time" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={(e, d) => onDateChange('start', 'time', e, d)} />
            )}
            {showEndPicker && (
                <DateTimePicker value={endDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={(e, d) => onDateChange('end', 'date', e, d)} />
            )}
            {showEndTimePicker && (
                <DateTimePicker value={endDate} mode="time" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={(e, d) => onDateChange('end', 'time', e, d)} />
            )}
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bgPrimary,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.lg,
        backgroundColor: colors.bgSurface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    headerButton: {
        padding: spacing.sm,
    },
    cancelButton: {
        fontSize: fontSizes.md,
        color: colors.textSecondary,
    },
    headerTitle: {
        fontSize: fontSizes.lg,
        fontWeight: fontWeights.semibold,
        color: colors.textPrimary,
    },
    saveButton: {
        fontSize: fontSizes.md,
        color: colors.interactive,
        fontWeight: fontWeights.bold,
    },
    content: {
        flex: 1,
        padding: spacing.lg,
    },
    card: {
        backgroundColor: colors.bgSurface,
        borderRadius: radii.xl,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        ...shadows.sm,
    },
    titleInput: {
        fontSize: fontSizes['2xl'],
        fontWeight: fontWeights.semibold,
        color: colors.textPrimary,
        paddingVertical: spacing.sm,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: spacing.md,
    },
    borderBottom: {
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    rowLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    label: {
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        fontWeight: fontWeights.medium,
    },
    labelIndent: {
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        marginLeft: 32,
    },
    dateTimeValue: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateText: {
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        marginRight: spacing.sm,
    },
    timeTag: {
        backgroundColor: colors.interactiveBg,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: radii.md,
    },
    timeText: {
        fontSize: fontSizes.sm,
        color: colors.interactive,
        fontWeight: fontWeights.semibold,
    },
    valueText: {
        fontSize: fontSizes.md,
        color: colors.textSecondary,
    },
    input: {
        flex: 1,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        textAlign: 'right',
    },
    textArea: {
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        marginTop: spacing.sm,
        minHeight: 80,
        lineHeight: 24,
    },
    pickerContainer: {
        backgroundColor: colors.bgPrimary,
        borderRadius: radii.md,
        marginBottom: spacing.md,
    },
    pickerOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    pickerOptionActive: {
        backgroundColor: colors.interactiveBg,
    },
    pickerOptionText: {
        fontSize: fontSizes.sm,
        color: colors.textPrimary,
    },
    pickerOptionTextActive: {
        color: colors.interactive,
        fontWeight: fontWeights.semibold,
    },
    colorScroll: {
        flexGrow: 0,
        marginLeft: spacing.lg,
    },
    colorOption: {
        width: 32,
        height: 32,
        borderRadius: radii.full,
        marginRight: spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    colorOptionSelected: {
        borderWidth: 2,
        borderColor: '#fff',
        ...shadows.md,
        transform: [{ scale: 1.1 }],
    },
    colorSelectedDot: {
        width: 12,
        height: 12,
        borderRadius: radii.full,
        backgroundColor: '#fff',
    },
});

export default EventForm;

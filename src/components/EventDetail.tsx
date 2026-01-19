/**
 * 事件详情组件 - Ink & Paper 设计系统
 * SVG 图标，专业排版
 */

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Platform,
} from 'react-native';
import { format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { CalendarEvent } from '../types/event';
import { getLunarFullInfo } from '../utils/lunarCalendar';

// 导入设计系统
import { colors, spacing, radii, fontSizes, fontWeights, shadows, iconSizes } from '../theme/tokens';
import { BellIcon, LocationIcon, NoteIcon, CloseIcon } from '../theme/icons';

// 共享设计系统
const COLORS = {
    primary: '#6366F1',
    text: '#1F2937',
    textSecondary: '#6B7280',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    border: '#E2E8F0',
    delete: '#EF4444',
    edit: '#3B82F6',
};

const SHADOWS = {
    lg: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
};

interface EventDetailProps {
    event: CalendarEvent;
    onClose: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

const EventDetail: React.FC<EventDetailProps> = ({
    event,
    onClose,
    onEdit,
    onDelete,
}) => {
    const startDate = parseISO(event.dtstart);
    const endDate = event.dtend ? parseISO(event.dtend) : null;
    const eventColor = event.color || COLORS.primary;

    const formatDateTime = () => {
        if (event.allDay) {
            if (endDate && format(startDate, 'yyyy-MM-dd') !== format(endDate, 'yyyy-MM-dd')) {
                return `${format(startDate, 'M月d日')} - ${format(endDate, 'M月d日')} · 全天`;
            }
            return `${format(startDate, 'M月d日 EEEE', { locale: zhCN })} · 全天`;
        }
        const startStr = format(startDate, 'M月d日 EEEE HH:mm', { locale: zhCN });
        if (endDate) {
            if (format(startDate, 'yyyy-MM-dd') === format(endDate, 'yyyy-MM-dd')) {
                return `${startStr} - ${format(endDate, 'HH:mm')}`;
            }
            return `${startStr} - ${format(endDate, 'M月d日 HH:mm')}`;
        }
        return startStr;
    };

    const getReminderText = () => {
        if (!event.alarms || event.alarms.length === 0) return '无提醒';
        const trigger = event.alarms[0].trigger;
        const match = trigger.match(/-PT?(\d+)([MHDS])/);
        if (!match) return '事件发生时';
        const value = parseInt(match[1], 10);
        const unit = match[2];
        switch (unit) {
            case 'M': return `${value}分钟前`;
            case 'H': return `${value}小时前`;
            case 'D': return `${value}天前`;
            default: return trigger;
        }
    };

    return (
        <View style={styles.container}>
            {/* 顶部彩色装饰条 */}
            <View style={[styles.headerBar, { backgroundColor: eventColor }]} />

            {/* 头部导航 */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                    <CloseIcon size={iconSizes.lg} color={colors.textSecondary} strokeWidth={1.5} />
                </TouchableOpacity>
                <View style={styles.headerActions}>
                    <TouchableOpacity style={styles.actionButton} onPress={onEdit}>
                        <Text style={[styles.actionText, { color: COLORS.edit }]}>编辑</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionButton, styles.deleteAction]} onPress={onDelete}>
                        <Text style={[styles.actionText, { color: COLORS.delete }]}>删除</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.mainInfo}>
                    <Text style={styles.title}>{event.summary}</Text>

                    <View style={styles.timeBlock}>
                        <View style={[styles.bullet, { backgroundColor: eventColor }]} />
                        <View>
                            <Text style={styles.timeText}>{formatDateTime()}</Text>
                            <Text style={styles.lunarText}>{getLunarFullInfo(startDate)}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.card}>
                    <DetailRow
                        Icon={BellIcon}
                        label="提醒"
                        value={getReminderText()}
                    />

                    {event.location && (
                        <DetailRow
                            Icon={LocationIcon}
                            label="地点"
                            value={event.location}
                        />
                    )}

                    {event.description && (
                        <View style={styles.descSection}>
                            <View style={styles.rowLabel}>
                                <NoteIcon size={iconSizes.md} color={colors.textSecondary} strokeWidth={1.75} />
                                <Text style={styles.label}>备注</Text>
                            </View>
                            <Text style={styles.descText}>{event.description}</Text>
                        </View>
                    )}

                    {event.categories && event.categories.length > 0 && (
                        <View style={styles.row}>
                            <Text style={styles.icon}>🏷️</Text>
                            <View style={styles.tagsContainer}>
                                {event.categories.map((cat, i) => (
                                    <View key={i} style={[styles.tag, { backgroundColor: `${eventColor}15` }]}>
                                        <Text style={[styles.tagText, { color: eventColor }]}>{cat}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}
                </View>

                <View style={styles.footer}>
                    <Text style={styles.metaText}>
                        创建: {format(parseISO(event.created), 'yyyy/M/d HH:mm')}
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
};

const DetailRow = ({ Icon, label, value }: { Icon: any, label: string, value: string }) => (
    <View style={styles.row}>
        <View style={styles.rowLabel}>
            <Icon size={iconSizes.md} color={colors.textSecondary} strokeWidth={1.75} />
            <Text style={styles.label}>{label}</Text>
        </View>
        <Text style={styles.value}>{value}</Text>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    headerBar: {
        height: 8,
        width: '100%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    closeButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeText: {
        fontSize: 24,
        color: '#666',
        marginTop: -2,
        fontWeight: '300',
    },
    headerActions: {
        flexDirection: 'row',
    },
    actionButton: {
        marginLeft: 16,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    deleteAction: {
        borderColor: '#FEE2E2',
        backgroundColor: '#FEF2F2',
    },
    actionText: {
        fontSize: 14,
        fontWeight: '600',
    },
    badgeContainer: {
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    badgeText: {
        fontSize: 12,
        color: '#6B7280',
        fontWeight: '500',
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    mainInfo: {
        marginBottom: 24,
    },
    title: {
        fontSize: 28,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 16,
        lineHeight: 34,
    },
    timeBlock: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    bullet: {
        width: 4,
        height: 48,
        borderRadius: 2,
        marginRight: 12,
        marginTop: 2,
    },
    timeText: {
        fontSize: 18,
        fontWeight: '500',
        color: COLORS.text,
        marginBottom: 4,
    },
    lunarText: {
        fontSize: 14,
        color: COLORS.textSecondary,
    },
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 20,
        ...SHADOWS.lg,
        marginBottom: 24,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    rowLabel: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    icon: {
        fontSize: 18,
        marginRight: 12,
        width: 24,
        textAlign: 'center',
    },
    label: {
        fontSize: 15,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    value: {
        fontSize: 15,
        color: COLORS.text,
        fontWeight: '500',
        flex: 1,
        textAlign: 'right',
        marginLeft: 16,
    },
    descSection: {
        paddingVertical: 16,
    },
    descText: {
        fontSize: 15,
        color: COLORS.text,
        lineHeight: 24,
        marginTop: 8,
        paddingLeft: 36,
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        flex: 1,
        justifyContent: 'flex-end',
    },
    tag: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 8,
    },
    tagText: {
        fontSize: 12,
        fontWeight: '600',
    },
    footer: {
        alignItems: 'center',
        paddingBottom: 40,
    },
    metaText: {
        fontSize: 12,
        color: '#9CA3AF',
    },
});

export default EventDetail;

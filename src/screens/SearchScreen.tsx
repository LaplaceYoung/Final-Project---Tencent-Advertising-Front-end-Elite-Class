/**
 * 全局搜索页面 - Ink & Paper 设计系统
 * SVG 图标，专业排版
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Modal,
    Keyboard,
    Platform,
} from 'react-native';
import { format, parseISO, addDays, addYears, startOfYear } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { CalendarEvent } from '../types/event';
import { getAllEvents } from '../services/eventService';
import EventDetail from '../components/EventDetail';
import { solarToLunar } from '../utils/lunarCalendar';

// 导入设计系统
import { colors, spacing, radii, fontSizes, fontWeights, shadows, iconSizes } from '../theme/tokens';
import { SearchIcon, CloseIcon, ChevronRightIcon, AlertIcon, CalendarIcon } from '../theme/icons';

interface SearchScreenProps {
    onClose: () => void;
}

interface GroupedEvents {
    date: string;
    dateLabel: string;
    events: CalendarEvent[];
}

const SearchScreen: React.FC<SearchScreenProps> = ({ onClose }) => {
    const [query, setQuery] = useState('');
    const [allEvents, setAllEvents] = useState<CalendarEvent[]>([]);
    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
    const [showDetail, setShowDetail] = useState(false);

    useEffect(() => {
        const loadEvents = async () => {
            const events = await getAllEvents();
            events.sort((a, b) => new Date(a.dtstart).getTime() - new Date(b.dtstart).getTime());
            setAllEvents(events);
        };
        loadEvents();
    }, []);

    const filteredEvents = useMemo(() => {
        if (!query.trim()) return [];
        const lowerQuery = query.toLowerCase().trim();

        // 搜索真实日程
        const matchedEvents = allEvents.filter(event => {
            const summary = event.summary?.toLowerCase() || '';
            const description = event.description?.toLowerCase() || '';
            const location = event.location?.toLowerCase() || '';
            return summary.includes(lowerQuery) || description.includes(lowerQuery) || location.includes(lowerQuery);
        });

        // 搜索农历节日 (在未来2年内查找)
        const festivals: CalendarEvent[] = [];
        const today = new Date();
        const endDate = addYears(today, 2);
        let currentDate = startOfYear(today);

        while (currentDate <= endDate) {
            const lunar = solarToLunar(currentDate);
            if (lunar.festival && lunar.festival.toLowerCase().includes(lowerQuery)) {
                // 创建虚拟节日事件
                festivals.push({
                    uid: `festival-${format(currentDate, 'yyyy-MM-dd')}-${lunar.festival}`,
                    summary: lunar.festival,
                    dtstart: currentDate.toISOString(),
                    dtend: currentDate.toISOString(),
                    allDay: true,
                    color: colors.accent, // 红色标记节日
                    description: `${lunar.yearName} ${lunar.monthName}${lunar.dayName}`,
                    created: currentDate.toISOString(),
                    lastModified: currentDate.toISOString(),
                });
            }
            currentDate = addDays(currentDate, 1);
        }

        // 合并并排序
        return [...matchedEvents, ...festivals].sort(
            (a, b) => new Date(a.dtstart).getTime() - new Date(b.dtstart).getTime()
        );
    }, [query, allEvents]);

    const groupedResults = useMemo((): GroupedEvents[] => {
        const groups: Record<string, CalendarEvent[]> = {};
        filteredEvents.forEach(event => {
            const dateKey = format(parseISO(event.dtstart), 'yyyy-MM-dd');
            if (!groups[dateKey]) groups[dateKey] = [];
            groups[dateKey].push(event);
        });
        return Object.entries(groups)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([date, events]) => ({
                date,
                dateLabel: format(parseISO(date), 'M月d日 EEEE', { locale: zhCN }),
                events,
            }));
    }, [filteredEvents]);

    const handleEventPress = (event: CalendarEvent) => {
        setSelectedEvent(event);
        setShowDetail(true);
        Keyboard.dismiss();
    };

    const highlightMatch = (text: string, q: string) => {
        if (!q.trim()) return <Text>{text}</Text>;
        const lowerText = text.toLowerCase();
        const lowerQuery = q.toLowerCase();
        const index = lowerText.indexOf(lowerQuery);
        if (index === -1) return <Text>{text}</Text>;
        return (
            <Text>
                {text.substring(0, index)}
                <Text style={styles.highlight}>{text.substring(index, index + q.length)}</Text>
                {text.substring(index + q.length)}
            </Text>
        );
    };

    const renderEventItem = (event: CalendarEvent) => (
        <TouchableOpacity
            key={event.uid}
            style={styles.eventItem}
            activeOpacity={0.7}
            onPress={() => handleEventPress(event)}
        >
            <View style={[styles.eventColorBar, { backgroundColor: event.color || colors.interactive }]} />
            <View style={styles.eventContent}>
                <Text style={styles.eventTitle} numberOfLines={1}>
                    {highlightMatch(event.summary, query)}
                </Text>
                <View style={styles.eventMeta}>
                    <Text style={styles.eventTime}>
                        {event.allDay ? '全天' : format(parseISO(event.dtstart), 'HH:mm')}
                    </Text>
                    {event.location && (
                        <Text style={styles.eventLocation} numberOfLines={1}>
                            · {highlightMatch(event.location, query)}
                        </Text>
                    )}
                </View>
                {event.subscriptionId && (
                    <View style={styles.subscriptionBadge}>
                        <Text style={styles.subscriptionBadgeText}>订阅</Text>
                    </View>
                )}
            </View>
            <ChevronRightIcon size={iconSizes.md} color={colors.textMuted} strokeWidth={1.5} />
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* 搜索头部 */}
            <View style={styles.header}>
                <View style={styles.searchBar}>
                    <SearchIcon size={iconSizes.md} color={colors.textTertiary} strokeWidth={1.75} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="搜索日程标题、地点或描述..."
                        placeholderTextColor={colors.textMuted}
                        value={query}
                        onChangeText={setQuery}
                        autoFocus
                        returnKeyType="search"
                    />
                    {query.length > 0 && (
                        <TouchableOpacity onPress={() => setQuery('')} style={styles.clearButton} activeOpacity={0.7}>
                            <CloseIcon size={iconSizes.md} color={colors.textTertiary} strokeWidth={1.75} />
                        </TouchableOpacity>
                    )}
                </View>
                <TouchableOpacity onPress={onClose} style={styles.cancelButton} activeOpacity={0.7}>
                    <Text style={styles.cancelText}>取消</Text>
                </TouchableOpacity>
            </View>

            {/* 搜索结果 */}
            <ScrollView style={styles.results} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {query.trim() === '' ? (
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconContainer}>
                            <SearchIcon size={56} color={colors.textMuted} strokeWidth={1} />
                        </View>
                        <Text style={styles.emptyTitle}>搜索日程</Text>
                        <Text style={styles.emptySubtitle}>输入关键词查找日程标题、地点或描述</Text>
                    </View>
                ) : filteredEvents.length === 0 ? (
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconContainer}>
                            <AlertIcon size={56} color={colors.textMuted} strokeWidth={1} />
                        </View>
                        <Text style={styles.emptyTitle}>未找到结果</Text>
                        <Text style={styles.emptySubtitle}>没有匹配 "{query}" 的日程</Text>
                    </View>
                ) : (
                    <>
                        <View style={styles.resultHeader}>
                            <Text style={styles.resultCount}>找到 {filteredEvents.length} 个结果</Text>
                        </View>
                        {groupedResults.map(group => (
                            <View key={group.date} style={styles.dateGroup}>
                                <Text style={styles.dateHeader}>{group.dateLabel}</Text>
                                {group.events.map(renderEventItem)}
                            </View>
                        ))}
                        <View style={{ height: 40 }} />
                    </>
                )}
            </ScrollView>

            {/* 事件详情 Modal */}
            <Modal visible={showDetail} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowDetail(false)}>
                {selectedEvent && (
                    <EventDetail
                        event={selectedEvent}
                        onClose={() => setShowDetail(false)}
                        onEdit={() => { }}
                        onDelete={() => { }}
                    />
                )}
            </Modal>
        </View>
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
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        backgroundColor: colors.bgSurface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        ...shadows.sm,
    },
    searchBar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.bgPrimary,
        borderRadius: radii.lg,
        paddingHorizontal: spacing.md,
        height: 44,
        marginRight: spacing.md,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.sm,
    },
    searchInput: {
        flex: 1,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
        paddingVertical: 0,
    },
    clearButton: {
        padding: spacing.xs,
    },
    cancelButton: {
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.xs,
    },
    cancelText: {
        fontSize: fontSizes.md,
        color: colors.interactive,
        fontWeight: fontWeights.medium,
    },
    results: {
        flex: 1,
    },
    emptyState: {
        alignItems: 'center',
        paddingTop: 100,
        paddingHorizontal: spacing['3xl'],
    },
    emptyIconContainer: {
        marginBottom: spacing.xl,
        opacity: 0.6,
    },
    emptyTitle: {
        fontSize: fontSizes.xl,
        fontWeight: fontWeights.semibold,
        color: colors.textPrimary,
        marginBottom: spacing.sm,
    },
    emptySubtitle: {
        fontSize: fontSizes.md,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
    resultHeader: {
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        paddingBottom: spacing.sm,
    },
    resultCount: {
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
        fontWeight: fontWeights.medium,
    },
    dateGroup: {
        marginBottom: spacing.lg,
    },
    dateHeader: {
        fontSize: fontSizes.sm,
        fontWeight: fontWeights.semibold,
        color: colors.interactive,
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.sm,
        backgroundColor: colors.interactiveBg,
    },
    eventItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.bgSurface,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        marginHorizontal: spacing.lg,
        marginTop: spacing.sm,
        borderRadius: radii.lg,
        ...shadows.sm,
        ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
    },
    eventColorBar: {
        width: 4,
        height: 40,
        borderRadius: radii.sm,
        marginRight: spacing.md,
    },
    eventContent: {
        flex: 1,
    },
    eventTitle: {
        fontSize: fontSizes.md,
        fontWeight: fontWeights.medium,
        color: colors.textPrimary,
        marginBottom: spacing.xs,
    },
    eventMeta: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    eventTime: {
        fontSize: fontSizes.sm,
        color: colors.textSecondary,
    },
    eventLocation: {
        fontSize: fontSizes.sm,
        color: colors.textTertiary,
        marginLeft: spacing.xs,
        flex: 1,
    },
    subscriptionBadge: {
        position: 'absolute',
        top: 0,
        right: 0,
        backgroundColor: colors.interactiveBg,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radii.sm,
    },
    subscriptionBadgeText: {
        fontSize: fontSizes.xs,
        color: colors.interactive,
        fontWeight: fontWeights.semibold,
    },
    highlight: {
        backgroundColor: colors.warningBg,
        fontWeight: fontWeights.semibold,
    },
});

export default SearchScreen;

/**
 * 日历视图组件 - Ink & Paper 设计系统
 * 设计灵感来自中国书法，SVG 图标，专业排版
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Modal,
    ScrollView,
    Animated,
    Dimensions,
    Platform,
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { format, parseISO, startOfWeek, addDays, isSameDay } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { CalendarEvent, ViewType, MarkedDates } from '../types/event';
import {
    getAllEvents,
    getEventsByDate,
    generateMarkedDates,
    deleteEvent,
} from '../services/eventService';
import { getLunarDateText, getLunarFullInfo } from '../utils/lunarCalendar';
import { showConfirm } from '../utils/alertUtils';
import EventForm from './EventForm';
import EventDetail from './EventDetail';
import SearchScreen from '../screens/SearchScreen';
import SettingsScreen from '../screens/SettingsScreen';

// 导入设计系统
import {
    colors,
    spacing,
    radii,
    fontSizes,
    fontWeights,
    shadows,
    iconSizes,
    touchTargetSize,
} from '../theme/tokens';
import {
    SearchIcon,
    SettingsIcon,
    PlusIcon,
    ClockIcon,
    LocationIcon,
    CalendarIcon,
} from '../theme/icons';

// 配置中文
LocaleConfig.locales['zh'] = {
    monthNames: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
    monthNamesShort: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    dayNames: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
    dayNamesShort: ['日', '一', '二', '三', '四', '五', '六'],
    today: '今天',
};
LocaleConfig.defaultLocale = 'zh';

// 设计系统 - Ink & Paper 调色板
const COLORS = {
    // 主色调 - 青绿交互色
    primary: colors.interactive,
    primaryLight: colors.interactiveLight,

    // 强调色 - 朱红
    accent: colors.accent,
    accentLight: colors.accentLight,

    // 状态色
    success: colors.success,
    warning: colors.warning,
    error: colors.error,

    // 中性色
    text: colors.textPrimary,
    textSecondary: colors.textSecondary,
    textTertiary: colors.textTertiary,

    // 背景
    background: colors.bgPrimary,
    surface: colors.bgSurface,
    surfaceHover: colors.bgSurfaceHover,

    // 边框
    border: colors.border,
    borderLight: colors.borderLight,

    // 特殊 - 农历红
    lunar: colors.accent,
    festival: colors.accent,
};

// 阴影预设
const SHADOWS = {
    sm: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    md: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 3,
    },
    lg: {
        shadowColor: '#6366F1',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6,
    },
    glow: {
        shadowColor: '#6366F1',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 8,
    },
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface CalendarViewProps {
    onEventChange?: () => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({ onEventChange }) => {
    const [viewType, setViewType] = useState<ViewType>('month');
    const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [calendarKey, setCalendarKey] = useState(0); // 强制日历刷新
    const [markedDates, setMarkedDates] = useState<MarkedDates>({});
    const [dayEvents, setDayEvents] = useState<CalendarEvent[]>([]);
    const [showEventForm, setShowEventForm] = useState(false);
    const [showEventDetail, setShowEventDetail] = useState(false);
    const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
    const [showSearch, setShowSearch] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [eventToDelete, setEventToDelete] = useState<string | null>(null);

    // 动画值
    const fabScale = new Animated.Value(1);
    const headerOpacity = new Animated.Value(1);

    const loadMarkedDates = useCallback(async () => {
        const marks = await generateMarkedDates();
        setMarkedDates({
            ...marks,
            [selectedDate]: {
                ...marks[selectedDate],
                selected: true,
                selectedColor: COLORS.primary,
            },
        });
    }, [selectedDate]);

    const loadDayEvents = useCallback(async () => {
        const events = await getEventsByDate(selectedDate);
        setDayEvents(events);
    }, [selectedDate]);

    useEffect(() => {
        loadMarkedDates();
        loadDayEvents();
    }, [selectedDate, loadMarkedDates, loadDayEvents]);

    const refreshData = async () => {
        await loadMarkedDates();
        await loadDayEvents();
        onEventChange?.();
    };

    const handleDayPress = (day: { dateString: string }) => {
        setSelectedDate(day.dateString);
    };

    const handleAddEvent = () => {
        // FAB 按压动画
        Animated.sequence([
            Animated.timing(fabScale, { toValue: 0.9, duration: 100, useNativeDriver: true }),
            Animated.timing(fabScale, { toValue: 1, duration: 100, useNativeDriver: true }),
        ]).start();

        setEditingEvent(null);
        setShowEventForm(true);
    };

    const handleEditEvent = (event: CalendarEvent) => {
        setEditingEvent(event);
        setShowEventForm(true);
        setShowEventDetail(false);
    };

    const handleDeleteEvent = (eventId: string) => {
        setEventToDelete(eventId);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (eventToDelete) {
            await deleteEvent(eventToDelete);
            await refreshData();
            setShowEventDetail(false);
            setShowDeleteModal(false);
            setEventToDelete(null);
        }
    };

    const handleEventPress = (event: CalendarEvent) => {
        setSelectedEvent(event);
        setShowEventDetail(true);
    };

    const handleFormSave = async () => {
        setShowEventForm(false);
        await refreshData();
    };

    const renderLunarDay = (date: Date) => {
        return getLunarDateText(date);
    };

    // 自定义日期渲染 - 优化版
    const renderDayComponent = ({ date, state }: any) => {
        const dateObj = new Date(date.year, date.month - 1, date.day);
        const lunarText = renderLunarDay(dateObj);
        const isSelected = date.dateString === selectedDate;
        const isToday = isSameDay(dateObj, new Date());
        const hasEvents = markedDates[date.dateString]?.marked;
        const isFestival = lunarText.includes('节') || lunarText.includes('春节') || lunarText.includes('中秋');

        return (
            <TouchableOpacity
                activeOpacity={0.7}
                style={[
                    styles.dayContainer,
                    isSelected && styles.selectedDay,
                    isToday && !isSelected && styles.today,
                ]}
                onPress={() => handleDayPress(date)}
            >
                <Text
                    style={[
                        styles.dayText,
                        state === 'disabled' && styles.disabledText,
                        isSelected && styles.selectedText,
                        isToday && !isSelected && styles.todayText,
                    ]}
                >
                    {date.day}
                </Text>
                <Text
                    style={[
                        styles.lunarText,
                        state === 'disabled' && styles.disabledText,
                        isSelected && styles.selectedText,
                        isFestival && !isSelected && styles.festivalText,
                    ]}
                >
                    {lunarText}
                </Text>
                {hasEvents && !isSelected && (
                    <View
                        style={[
                            styles.eventIndicator,
                            { backgroundColor: markedDates[date.dateString]?.dots?.[0]?.color || COLORS.accent }
                        ]}
                    />
                )}
                {hasEvents && isSelected && (
                    <View style={styles.eventIndicatorSelected} />
                )}
            </TouchableOpacity>
        );
    };

    // 渲染周视图
    const renderWeekView = () => {
        const weekStart = startOfWeek(parseISO(selectedDate), { weekStartsOn: 0 });
        const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

        return (
            <View style={styles.weekView}>
                <View style={styles.weekHeader}>
                    {weekDays.map((day, index) => {
                        const dateStr = format(day, 'yyyy-MM-dd');
                        const isSelected = dateStr === selectedDate;
                        const isToday = isSameDay(day, new Date());

                        return (
                            <TouchableOpacity
                                key={index}
                                activeOpacity={0.7}
                                style={[
                                    styles.weekDayContainer,
                                    isSelected && styles.selectedWeekDay,
                                    isToday && !isSelected && styles.todayWeekDay,
                                ]}
                                onPress={() => setSelectedDate(dateStr)}
                            >
                                <Text style={[styles.weekDayName, isSelected && styles.selectedText]}>
                                    {format(day, 'EEE', { locale: zhCN })}
                                </Text>
                                <Text style={[styles.weekDayNumber, isSelected && styles.selectedText]}>
                                    {format(day, 'd')}
                                </Text>
                                <Text style={[styles.weekLunarText, isSelected && styles.selectedText]}>
                                    {renderLunarDay(day)}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
                {renderEventList()}
            </View>
        );
    };

    // 渲染日视图
    const renderDayView = () => {
        return (
            <View style={styles.dayView}>
                <View style={styles.dayHeader}>
                    <Text style={styles.dayHeaderDate}>
                        {format(parseISO(selectedDate), 'yyyy年M月d日 EEEE', { locale: zhCN })}
                    </Text>
                    <Text style={styles.dayHeaderLunar}>
                        {getLunarFullInfo(parseISO(selectedDate))}
                    </Text>
                </View>
                {renderEventList()}
            </View>
        );
    };

    // 渲染事件列表 - 优化版 (移除嵌套 ScrollView)
    const renderEventList = () => {
        return (
            <View
                style={styles.eventListContent}
            >
                {dayEvents.length === 0 ? (
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconContainer}>
                            <CalendarIcon size={48} color={colors.textMuted} strokeWidth={1.25} />
                        </View>
                        <Text style={styles.emptyTitle}>暂无日程</Text>
                        <Text style={styles.emptySubtitle}>点击下方按钮添加新日程</Text>
                        <TouchableOpacity
                            activeOpacity={0.8}
                            style={styles.addButton}
                            onPress={handleAddEvent}
                        >
                            <Text style={styles.addButtonText}>添加日程</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>
                        {dayEvents.map((event, index) => (
                            <TouchableOpacity
                                key={event.uid}
                                activeOpacity={0.8}
                                style={[
                                    styles.eventCard,
                                    { borderLeftColor: event.color || COLORS.primary },
                                    index === 0 && styles.eventCardFirst,
                                ]}
                                onPress={() => handleEventPress(event)}
                            >
                                <View style={styles.eventCardHeader}>
                                    <View style={[styles.eventColorDot, { backgroundColor: event.color || COLORS.primary }]} />
                                    <Text style={styles.eventTitle} numberOfLines={1}>{event.summary}</Text>
                                </View>
                                <View style={styles.eventMeta}>
                                    <View style={styles.eventTimeContainer}>
                                        <ClockIcon size={iconSizes.sm} color={colors.textTertiary} strokeWidth={1.75} />
                                        <Text style={styles.eventTime}>
                                            {event.allDay ? '全天' : format(parseISO(event.dtstart), 'HH:mm')}
                                            {event.dtend && !event.allDay && ` - ${format(parseISO(event.dtend), 'HH:mm')}`}
                                        </Text>
                                    </View>
                                    {event.location && (
                                        <View style={styles.eventLocationContainer}>
                                            <LocationIcon size={iconSizes.sm} color={colors.textTertiary} strokeWidth={1.75} />
                                            <Text style={styles.eventLocation} numberOfLines={1}>{event.location}</Text>
                                        </View>
                                    )}
                                </View>
                            </TouchableOpacity>
                        ))}
                        <TouchableOpacity
                            activeOpacity={0.7}
                            style={styles.addEventInline}
                            onPress={handleAddEvent}
                        >
                            <View style={styles.addEventInlineIcon}>
                                <PlusIcon size={iconSizes.md} color={colors.interactive} strokeWidth={2} />
                            </View>
                            <Text style={styles.addEventInlineText}>添加更多日程</Text>
                        </TouchableOpacity>
                    </>
                )}
            </View>
        );
    };

    // 渲染视图切换按钮 - 优化版
    const renderViewSwitcher = () => {
        const views: { type: ViewType; label: string }[] = [
            { type: 'month', label: '月' },
            { type: 'week', label: '周' },
            { type: 'day', label: '日' },
        ];

        return (
            <View style={styles.viewSwitcher}>
                {views.map(({ type, label }) => (
                    <TouchableOpacity
                        key={type}
                        activeOpacity={0.8}
                        style={[styles.viewButton, viewType === type && styles.activeViewButton]}
                        onPress={() => setViewType(type)}
                    >
                        <Text style={[styles.viewButtonText, viewType === type && styles.activeViewButtonText]}>
                            {label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* 头部导航 - 优化版 */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        style={styles.todayButtonContainer}
                        onPress={() => {
                            const today = format(new Date(), 'yyyy-MM-dd');
                            setSelectedDate(today);
                            setCalendarKey(prev => prev + 1); // 强制日历刷新到当前月份
                        }}
                    >
                        <Text style={styles.todayButton}>今天</Text>
                    </TouchableOpacity>
                </View>
                <Text style={styles.headerTitle}>
                    {format(parseISO(selectedDate), 'yyyy年M月', { locale: zhCN })}
                </Text>
                <View style={styles.headerRight}>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        style={styles.headerIconButton}
                        onPress={() => setShowSearch(true)}
                    >
                        <SearchIcon size={iconSizes.lg} color={colors.textSecondary} strokeWidth={1.75} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        style={styles.headerIconButton}
                        onPress={() => setShowSettings(true)}
                    >
                        <SettingsIcon size={iconSizes.lg} color={colors.textSecondary} strokeWidth={1.75} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* 视图切换器 */}
            <View style={styles.viewSwitcherContainer}>
                {renderViewSwitcher()}
            </View>

            {/* 日历视图 - 统一滚动 */}
            {viewType === 'month' && (
                <ScrollView
                    style={styles.monthScrollView}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.monthScrollContent}
                >
                    <Calendar
                        key={calendarKey}
                        current={selectedDate}
                        onDayPress={handleDayPress}
                        dayComponent={renderDayComponent}
                        monthFormat={'yyyy年M月'}
                        hideExtraDays={false}
                        enableSwipeMonths={true}
                        style={styles.calendar}
                        theme={{
                            backgroundColor: COLORS.surface,
                            calendarBackground: COLORS.surface,
                            textSectionTitleColor: COLORS.textSecondary,
                            selectedDayBackgroundColor: COLORS.primary,
                            selectedDayTextColor: '#ffffff',
                            todayTextColor: COLORS.primary,
                            dayTextColor: COLORS.text,
                            textDisabledColor: COLORS.textTertiary,
                            arrowColor: COLORS.primary,
                            monthTextColor: COLORS.text,
                            textMonthFontWeight: '600',
                            textDayHeaderFontWeight: '500',
                        }}
                    />
                    {renderEventList()}
                </ScrollView>
            )}

            {viewType === 'week' && renderWeekView()}
            {viewType === 'day' && renderDayView()}

            {/* 浮动添加按钮 - 优化版 */}
            <Animated.View
                style={[
                    styles.fabContainer,
                    { transform: [{ scale: fabScale }] }
                ]}
            >
                <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.fab}
                    onPress={handleAddEvent}
                >
                    <PlusIcon size={iconSizes.xl} color="#FFFFFF" strokeWidth={2} />
                </TouchableOpacity>
            </Animated.View>

            {/* Modal - 添加/编辑事件表单 */}
            <Modal
                visible={showEventForm}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setShowEventForm(false)}
            >
                <EventForm
                    event={editingEvent}
                    selectedDate={selectedDate}
                    onClose={() => setShowEventForm(false)}
                    onSave={handleFormSave}
                />
            </Modal>

            {/* Modal - 事件详情 */}
            <Modal
                visible={showEventDetail}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setShowEventDetail(false)}
            >
                {selectedEvent && (
                    <EventDetail
                        event={selectedEvent}
                        onClose={() => setShowEventDetail(false)}
                        onEdit={() => handleEditEvent(selectedEvent)}
                        onDelete={() => handleDeleteEvent(selectedEvent.uid)}
                    />
                )}
            </Modal>

            {/* Modal - 搜索 */}
            <Modal
                visible={showSearch}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setShowSearch(false)}
            >
                <SearchScreen onClose={() => setShowSearch(false)} />
            </Modal>

            {/* Modal - 设置 */}
            <Modal
                visible={showSettings}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setShowSettings(false)}
            >
                <SettingsScreen
                    onClose={() => setShowSettings(false)}
                    onDataChange={refreshData}
                />
            </Modal>

            {/* Modal - 删除确认 */}
            <Modal
                visible={showDeleteModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowDeleteModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>确认删除</Text>
                        <Text style={styles.modalMessage}>确定要删除这个日程吗？此操作无法撤销。</Text>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => setShowDeleteModal(false)}
                            >
                                <Text style={styles.cancelButtonText}>取消</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.deleteButton]}
                                onPress={confirmDelete}
                            >
                                <Text style={styles.deleteButtonText}>删除</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },

    // 头部样式 - 优化
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
        ...SHADOWS.sm,
    },
    todayButtonContainer: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: COLORS.background,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    todayButton: {
        color: COLORS.primary,
        fontSize: 14,
        fontWeight: '600',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.text,
        letterSpacing: -0.5,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerIconButton: {
        padding: 8,
        marginLeft: 4,
    },
    headerIcon: {
        fontSize: 20,
    },
    viewSwitcherContainer: {
        alignItems: 'center',
        paddingVertical: 8,
        backgroundColor: COLORS.surface,
    },

    // 视图切换器 - 优化
    viewSwitcher: {
        flexDirection: 'row',
        backgroundColor: COLORS.background,
        borderRadius: 12,
        padding: 4,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    viewButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    activeViewButton: {
        backgroundColor: COLORS.primary,
        ...SHADOWS.md,
    },
    viewButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: COLORS.textSecondary,
    },
    activeViewButtonText: {
        color: '#fff',
        fontWeight: '600',
    },

    // 日历样式
    calendar: {
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
    },

    // 日期容器 - 优化
    dayContainer: {
        width: 46,
        height: 58,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        marginVertical: 2,
    },
    selectedDay: {
        backgroundColor: COLORS.primary,
        ...SHADOWS.lg,
    },
    today: {
        backgroundColor: `${COLORS.primary}15`,
        borderWidth: 1,
        borderColor: COLORS.primary,
    },
    dayText: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.text,
    },
    todayText: {
        color: COLORS.primary,
    },
    lunarText: {
        fontSize: 10,
        color: COLORS.textTertiary,
        marginTop: 2,
    },
    festivalText: {
        color: COLORS.lunar,
        fontWeight: '500',
    },
    disabledText: {
        color: COLORS.textTertiary,
        opacity: 0.5,
    },
    selectedText: {
        color: '#fff',
    },

    // 事件指示器
    eventIndicator: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: COLORS.accent,
        position: 'absolute',
        bottom: 4,
    },
    eventIndicatorSelected: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#fff',
        position: 'absolute',
        bottom: 4,
    },

    // 周视图样式
    weekView: {
        flex: 1,
    },
    weekHeader: {
        flexDirection: 'row',
        backgroundColor: COLORS.surface,
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
    },
    weekDayContainer: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 10,
        borderRadius: 12,
        marginHorizontal: 3,
    },
    selectedWeekDay: {
        backgroundColor: COLORS.primary,
        ...SHADOWS.lg,
    },
    todayWeekDay: {
        backgroundColor: `${COLORS.primary}15`,
        borderWidth: 1,
        borderColor: COLORS.primary,
    },
    weekDayName: {
        fontSize: 12,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    weekDayNumber: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.text,
        marginTop: 4,
    },
    weekLunarText: {
        fontSize: 10,
        color: COLORS.textTertiary,
        marginTop: 2,
    },

    // 日视图样式
    dayView: {
        flex: 1,
    },
    dayHeader: {
        padding: 20,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.borderLight,
    },
    dayHeaderDate: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.text,
        letterSpacing: -0.5,
    },
    dayHeaderLunar: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginTop: 6,
    },

    // 月视图统一滚动容器
    monthScrollView: {
        flex: 1,
    },
    monthScrollContent: {
        flexGrow: 1,
    },

    // 事件列表样式 - 优化
    eventList: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    eventListContent: {
        padding: 16,
        paddingBottom: 100,
    },

    // 空状态 - 优化
    emptyState: {
        alignItems: 'center',
        paddingVertical: 60,
        paddingHorizontal: 20,
    },
    emptyIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: `${COLORS.primary}15`,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    emptyIcon: {
        fontSize: 36,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.text,
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginBottom: 24,
    },
    addButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 25,
        ...SHADOWS.lg,
    },
    addButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },

    // 事件卡片 - 优化
    eventCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderLeftWidth: 4,
        ...SHADOWS.md,
    },
    eventCardFirst: {
        marginTop: 4,
    },
    eventCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    eventColorDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: 10,
    },
    eventTitle: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.text,
    },
    eventMeta: {
        paddingLeft: 20,
    },
    eventTimeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    eventTimeIcon: {
        fontSize: 12,
        marginRight: 6,
    },
    eventTime: {
        fontSize: 14,
        color: COLORS.textSecondary,
    },
    eventLocationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    eventLocationIcon: {
        fontSize: 12,
        marginRight: 6,
    },
    eventLocation: {
        flex: 1,
        fontSize: 13,
        color: COLORS.textTertiary,
    },

    // 添加日程内联按钮
    addEventInline: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        marginTop: 4,
    },
    addEventInlineIcon: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: COLORS.background,
        borderWidth: 2,
        borderColor: COLORS.primary,
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    addEventInlineIconText: {
        fontSize: 18,
        color: COLORS.primary,
        fontWeight: '600',
        marginTop: -1,
    },
    addEventInlineText: {
        color: COLORS.primary,
        fontSize: 15,
        fontWeight: '500',
    },

    // 浮动按钮 - 优化
    fabContainer: {
        position: 'absolute',
        right: 24,
        bottom: 32,
    },
    fab: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
        ...SHADOWS.glow,
    },
    fabIcon: {
        fontSize: 32,
        color: '#fff',
        fontWeight: '300',
        marginTop: -2,
    },

    // Modal 样式
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        maxWidth: 320,
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        ...SHADOWS.lg,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 12,
    },
    modalMessage: {
        fontSize: 16,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 22,
    },
    modalActions: {
        flexDirection: 'row',
        width: '100%',
        gap: 12,
    },
    modalButton: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButton: {
        backgroundColor: COLORS.background,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    deleteButton: {
        backgroundColor: COLORS.error,
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.text,
    },
    deleteButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
});

export default CalendarView;

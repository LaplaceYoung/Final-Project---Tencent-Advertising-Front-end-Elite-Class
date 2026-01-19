/**
 * 订阅管理页面 - Ink & Paper 设计系统
 * SVG 图标，专业排版
 */

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
    Alert,
    Modal,
    ActivityIndicator,
    Platform,
} from 'react-native';
import { CalendarSubscription } from '../types/event';
import {
    getSubscriptions,
    addSubscription,
    removeSubscription,
    syncSubscription,
    toggleSubscription,
} from '../services/subscriptionService';

// 导入设计系统
import { colors, spacing, radii, fontSizes, fontWeights, shadows, iconSizes } from '../theme/tokens';
import {
    RssIcon,
    RefreshIcon,
    TrashIcon,
    VisibleIcon,
    HiddenIcon,
    PlusIcon,
    ChevronLeftIcon,
} from '../theme/icons';

interface SubscriptionScreenProps {
    onClose: () => void;
    onDataChange: () => void;
}

const SubscriptionScreen: React.FC<SubscriptionScreenProps> = ({ onClose, onDataChange }) => {
    const [subscriptions, setSubscriptions] = useState<CalendarSubscription[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);

    const [newUrl, setNewUrl] = useState('');
    const [newName, setNewName] = useState('');
    const [newColor, setNewColor] = useState(colors.interactive);

    useEffect(() => {
        loadSubscriptions();
    }, []);

    const loadSubscriptions = async () => {
        const subs = await getSubscriptions();
        setSubscriptions(subs);
    };

    const handleAddKey = async () => {
        if (!newUrl || !newName) return Alert.alert('提示', '请输入名称和 URL');
        setIsLoading(true);
        try {
            await addSubscription(newUrl, newName, newColor);
            setShowAddModal(false);
            setNewUrl('');
            setNewName('');
            await loadSubscriptions();
            onDataChange();
            Alert.alert('成功', '订阅添加成功并已同步');
        } catch (e) {
            Alert.alert('失败', '无法添加订阅，请检查 URL 是否有效');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert('删除订阅', '确定要删除此订阅吗？相关日程也将被移除。', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除',
                style: 'destructive',
                onPress: async () => {
                    setIsLoading(true);
                    await removeSubscription(id);
                    await loadSubscriptions();
                    onDataChange();
                    setIsLoading(false);
                },
            },
        ]);
    };

    const handleSync = async (sub: CalendarSubscription) => {
        setIsLoading(true);
        try {
            await syncSubscription(sub);
            await loadSubscriptions();
            onDataChange();
            Alert.alert('成功', '同步完成');
        } catch (e) {
            Alert.alert('失败', '同步失败，请检查网络');
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggle = async (sub: CalendarSubscription) => {
        await toggleSubscription(sub.id, !sub.enabled);
        await loadSubscriptions();
        onDataChange();
    };

    const SubscriptionItem = ({ sub }: { sub: CalendarSubscription }) => (
        <View style={styles.card}>
            <View style={[styles.cardHeader, { borderLeftColor: sub.color }]}>
                <View style={styles.headerInfo}>
                    <Text style={styles.subName}>{sub.name}</Text>
                    <Text style={styles.subUrl} numberOfLines={1}>{sub.url}</Text>
                </View>
                <View style={styles.actions}>
                    <TouchableOpacity
                        style={[styles.actionBtn, !sub.enabled && styles.disabledBtn]}
                        onPress={() => handleToggle(sub)}
                        activeOpacity={0.7}
                    >
                        {sub.enabled ? (
                            <VisibleIcon size={iconSizes.md} color={colors.textSecondary} strokeWidth={1.75} />
                        ) : (
                            <HiddenIcon size={iconSizes.md} color={colors.textMuted} strokeWidth={1.75} />
                        )}
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => handleSync(sub)} activeOpacity={0.7}>
                        <RefreshIcon size={iconSizes.md} color={colors.interactive} strokeWidth={1.75} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => handleDelete(sub.id)} activeOpacity={0.7}>
                        <TrashIcon size={iconSizes.md} color={colors.error} strokeWidth={1.75} />
                    </TouchableOpacity>
                </View>
            </View>
            <View style={styles.cardFooter}>
                <Text style={styles.lastSync}>
                    上次同步: {sub.lastSync ? new Date(sub.lastSync).toLocaleString() : '从未'}
                </Text>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
                    <ChevronLeftIcon size={iconSizes.lg} color={colors.textSecondary} strokeWidth={1.75} />
                    <Text style={styles.closeText}>返回</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>订阅管理</Text>
                <TouchableOpacity onPress={() => setShowAddModal(true)} style={styles.addBtn} activeOpacity={0.7}>
                    <PlusIcon size={iconSizes.lg} color={colors.interactive} strokeWidth={2} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {subscriptions.length === 0 ? (
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconContainer}>
                            <RssIcon size={64} color={colors.textMuted} strokeWidth={1} />
                        </View>
                        <Text style={styles.emptyTitle}>暂无订阅</Text>
                        <Text style={styles.emptySubtitle}>
                            添加 iCalendar URL (如 Google Calendar, 节假日日历) 以自动同步日程。
                        </Text>
                        <TouchableOpacity style={styles.mainAddBtn} onPress={() => setShowAddModal(true)} activeOpacity={0.8}>
                            <Text style={styles.mainAddBtnText}>添加订阅</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    subscriptions.map(sub => <SubscriptionItem key={sub.id} sub={sub} />)
                )}
            </ScrollView>

            {/* Loading Overlay */}
            {isLoading && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#fff" />
                    <Text style={styles.loadingText}>正在处理...</Text>
                </View>
            )}

            {/* Add Subscription Modal */}
            <Modal visible={showAddModal} transparent animationType="slide">
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>添加新订阅</Text>

                        <Text style={styles.label}>名称</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="例如: 中国节假日"
                            placeholderTextColor={colors.textMuted}
                            value={newName}
                            onChangeText={setNewName}
                        />

                        <Text style={styles.label}>iCal URL</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="https://example.com/calendar.ics"
                            placeholderTextColor={colors.textMuted}
                            value={newUrl}
                            onChangeText={setNewUrl}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />

                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setShowAddModal(false)} activeOpacity={0.7}>
                                <Text style={styles.modalBtnTextCancel}>取消</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.modalBtnConfirm} onPress={handleAddKey} activeOpacity={0.8}>
                                <Text style={styles.modalBtnTextConfirm}>添加</Text>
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
        backgroundColor: colors.bgPrimary,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        backgroundColor: colors.bgSurface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        ...shadows.sm,
    },
    headerTitle: {
        fontSize: fontSizes.lg,
        fontWeight: fontWeights.bold,
        color: colors.textPrimary,
    },
    closeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.sm,
        gap: spacing.xs,
    },
    closeText: {
        fontSize: fontSizes.md,
        color: colors.textSecondary,
    },
    addBtn: {
        padding: spacing.sm,
    },
    content: {
        padding: spacing.xl,
    },
    card: {
        backgroundColor: colors.bgSurface,
        borderRadius: radii.lg,
        marginBottom: spacing.lg,
        overflow: 'hidden',
        ...shadows.sm,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: spacing.lg,
        borderLeftWidth: 4,
    },
    headerInfo: {
        flex: 1,
        marginRight: spacing.md,
    },
    subName: {
        fontSize: fontSizes.md,
        fontWeight: fontWeights.semibold,
        color: colors.textPrimary,
        marginBottom: spacing.xs,
    },
    subUrl: {
        fontSize: fontSizes.xs,
        color: colors.textSecondary,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    actionBtn: {
        padding: spacing.sm,
        borderRadius: radii.md,
        backgroundColor: colors.bgMuted,
        ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
    },
    disabledBtn: {
        opacity: 0.5,
    },
    deleteBtn: {
        backgroundColor: colors.errorBg,
    },
    cardFooter: {
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.md,
    },
    lastSync: {
        fontSize: fontSizes.xs,
        color: colors.textMuted,
    },
    emptyState: {
        alignItems: 'center',
        paddingTop: 80,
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
        marginHorizontal: spacing['3xl'],
        lineHeight: 22,
        marginBottom: spacing.xl,
    },
    mainAddBtn: {
        backgroundColor: colors.interactive,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing['2xl'],
        borderRadius: radii.full,
        ...shadows.md,
    },
    mainAddBtnText: {
        color: '#fff',
        fontSize: fontSizes.md,
        fontWeight: fontWeights.semibold,
    },

    // Modal
    modalContainer: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        padding: spacing.xl,
    },
    modalContent: {
        backgroundColor: colors.bgSurface,
        borderRadius: radii.xl,
        padding: spacing['2xl'],
    },
    modalTitle: {
        fontSize: fontSizes.xl,
        fontWeight: fontWeights.bold,
        marginBottom: spacing.xl,
        textAlign: 'center',
        color: colors.textPrimary,
    },
    label: {
        fontSize: fontSizes.sm,
        fontWeight: fontWeights.semibold,
        color: colors.textPrimary,
        marginBottom: spacing.sm,
        marginTop: spacing.sm,
    },
    input: {
        backgroundColor: colors.bgPrimary,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.lg,
        padding: spacing.md,
        fontSize: fontSizes.md,
        color: colors.textPrimary,
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: spacing['2xl'],
        gap: spacing.md,
    },
    modalBtnCancel: {
        flex: 1,
        padding: spacing.md,
        borderRadius: radii.lg,
        backgroundColor: colors.bgMuted,
        alignItems: 'center',
    },
    modalBtnConfirm: {
        flex: 1,
        padding: spacing.md,
        borderRadius: radii.lg,
        backgroundColor: colors.interactive,
        alignItems: 'center',
    },
    modalBtnTextCancel: {
        fontSize: fontSizes.md,
        fontWeight: fontWeights.semibold,
        color: colors.textSecondary,
    },
    modalBtnTextConfirm: {
        fontSize: fontSizes.md,
        fontWeight: fontWeights.semibold,
        color: '#fff',
    },

    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        color: '#fff',
        marginTop: spacing.md,
        fontWeight: fontWeights.semibold,
    },
});

export default SubscriptionScreen;

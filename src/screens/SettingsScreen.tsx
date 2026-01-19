/**
 * 设置页面 - Ink & Paper 设计系统
 * SVG 图标，专业排版
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Modal,
    ActivityIndicator,
    Platform,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { exportToICS, importFromICS } from '../utils/icalParser';
import { getAllEvents, createEvent, clearAllEvents } from '../services/eventService';
import { requestNotificationPermission, cancelAllNotifications } from '../services/notificationService';
import { showAlert, showConfirm } from '../utils/alertUtils';
import SubscriptionScreen from './SubscriptionScreen';

// 导入设计系统
import { colors, spacing, radii, fontSizes, fontWeights, shadows, iconSizes } from '../theme/tokens';
import {
    RssIcon,
    UploadIcon,
    DownloadIcon,
    BellIcon,
    TrashIcon,
    ChevronRightIcon,
    CloseIcon,
} from '../theme/icons';

interface SettingsScreenProps {
    onClose: () => void;
    onDataChange: () => void;
}

interface MenuItemProps {
    Icon: React.ElementType;
    title: string;
    subtitle: string;
    onPress: () => void;
    danger?: boolean;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({ onClose, onDataChange }) => {
    const [isExporting, setIsExporting] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [showSubscription, setShowSubscription] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);
    const [showClearModal, setShowClearModal] = useState(false);
    const [exportResult, setExportResult] = useState<{ success: boolean; message: string } | null>(null);

    const handleExport = async () => {
        setIsExporting(true);
        try {
            const events = await getAllEvents();
            if (events.length === 0) {
                setExportResult({ success: false, message: '暂无日程可导出' });
                setShowExportModal(true);
                setIsExporting(false);
                return;
            }

            const icsContent = exportToICS(events);
            const fileName = `calendar_${new Date().toISOString().split('T')[0]}.ics`;

            if (Platform.OS === 'web') {
                const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = fileName;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setExportResult({ success: true, message: `已导出 ${events.length} 个日程` });
            } else {
                const filePath = `${FileSystem.documentDirectory}${fileName}`;
                await FileSystem.writeAsStringAsync(filePath, icsContent, { encoding: FileSystem.EncodingType.UTF8 });

                if (await Sharing.isAvailableAsync()) {
                    await Sharing.shareAsync(filePath, { mimeType: 'text/calendar', dialogTitle: '导出日历' });
                } else {
                    setExportResult({ success: true, message: `已导出 ${events.length} 个日程` });
                }
            }
            setShowExportModal(true);
        } catch (error) {
            console.error(error);
            setExportResult({ success: false, message: '导出失败' });
            setShowExportModal(true);
        } finally {
            setIsExporting(false);
        }
    };

    const handleImport = async () => {
        setIsImporting(true);
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['text/calendar', 'application/ics', '*/*'],
                copyToCacheDirectory: true
            });
            if (result.canceled) return;

            const file = result.assets[0];
            let content = '';

            if (Platform.OS === 'web') {
                const response = await fetch(file.uri);
                content = await response.text();
            } else {
                content = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.UTF8 });
            }

            const events = importFromICS(content);

            if (events.length === 0) {
                setExportResult({ success: false, message: '文件为空或格式错误' });
                setShowExportModal(true);
                return;
            }

            let importedCount = 0;
            for (const event of events) {
                try {
                    await createEvent({ ...event, uid: undefined as any });
                    importedCount++;
                } catch (e) { console.error(e); }
            }
            setExportResult({ success: true, message: `已导入 ${importedCount} 个日程` });
            setShowExportModal(true);
            onDataChange();
        } catch (error) {
            setExportResult({ success: false, message: '导入失败，文件格式可能不正确' });
            setShowExportModal(true);
        } finally {
            setIsImporting(false);
        }
    };

    const handleClearData = () => {
        setShowClearModal(true);
    };

    const confirmClearData = async () => {
        await clearAllEvents();
        await cancelAllNotifications();
        onDataChange();
        setShowClearModal(false);
        setExportResult({ success: true, message: '数据已清空' });
        setShowExportModal(true);
    };

    const handleNotificationSettings = async () => {
        const granted = await requestNotificationPermission();
        setExportResult({
            success: granted,
            message: granted ? '已开启通知权限' : '通知权限未授权，请在系统设置中开启'
        });
        setShowExportModal(true);
    };

    const MenuItem: React.FC<MenuItemProps> = ({ Icon, title, subtitle, onPress, danger = false }) => (
        <TouchableOpacity
            style={styles.menuItem}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={[styles.menuIconContainer, danger && styles.dangerIconContainer]}>
                <Icon
                    size={iconSizes.md}
                    color={danger ? colors.error : colors.interactive}
                    strokeWidth={1.75}
                />
            </View>
            <View style={styles.menuContent}>
                <Text style={[styles.menuTitle, danger && styles.dangerText]}>{title}</Text>
                <Text style={styles.menuSubtitle}>{subtitle}</Text>
            </View>
            <ChevronRightIcon size={iconSizes.md} color={colors.textMuted} strokeWidth={1.5} />
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* 订阅管理子页面 Modal */}
            <Modal visible={showSubscription} animationType="slide" presentationStyle="pageSheet">
                <SubscriptionScreen onClose={() => setShowSubscription(false)} onDataChange={onDataChange} />
            </Modal>

            {/* 头部 */}
            <View style={styles.header}>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
                    <CloseIcon size={iconSizes.lg} color={colors.textSecondary} strokeWidth={1.75} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>设置</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* 订阅 */}
                <Text style={styles.sectionTitle}>日历订阅</Text>
                <View style={styles.card}>
                    <MenuItem
                        Icon={RssIcon}
                        title="订阅管理"
                        subtitle="添加外部 iCal 链接"
                        onPress={() => setShowSubscription(true)}
                    />
                </View>

                {/* 数据管理 */}
                <Text style={styles.sectionTitle}>数据管理</Text>
                <View style={styles.card}>
                    <MenuItem
                        Icon={UploadIcon}
                        title="导出日历"
                        subtitle="备份 .ics 文件"
                        onPress={handleExport}
                    />
                    <View style={styles.divider} />
                    <MenuItem
                        Icon={DownloadIcon}
                        title="导入日历"
                        subtitle="从 .ics 文件恢复"
                        onPress={handleImport}
                    />
                </View>

                {/* 高级 */}
                <Text style={styles.sectionTitle}>高级</Text>
                <View style={styles.card}>
                    <MenuItem
                        Icon={BellIcon}
                        title="通知设置"
                        subtitle="配置提醒权限"
                        onPress={handleNotificationSettings}
                    />
                    <View style={styles.divider} />
                    <MenuItem
                        Icon={TrashIcon}
                        title="清空数据"
                        subtitle="删除所有日程"
                        onPress={handleClearData}
                        danger
                    />
                </View>

                {/* 底部信息 */}
                <View style={styles.footer}>
                    <Text style={styles.appName}>Calendar Pro</Text>
                    <Text style={styles.version}>v2.0.0 · Ink & Paper</Text>
                </View>
            </ScrollView>

            {/* 导出结果 Modal */}
            <Modal
                visible={showExportModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowExportModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={[styles.iconContainer, !exportResult?.success && styles.errorIconContainer]}>
                            {exportResult?.success ? (
                                <UploadIcon size={32} color={colors.success} strokeWidth={2} />
                            ) : (
                                <CloseIcon size={32} color={colors.error} strokeWidth={2} />
                            )}
                        </View>
                        <Text style={styles.modalTitle}>{exportResult?.success ? '导出成功' : '导出失败'}</Text>
                        <Text style={styles.modalMessage}>{exportResult?.message}</Text>
                        <TouchableOpacity
                            style={styles.modalButton}
                            onPress={() => setShowExportModal(false)}
                        >
                            <Text style={styles.modalButtonText}>确定</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* 清空数据确认 Modal */}
            <Modal
                visible={showClearModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowClearModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>确认清空</Text>
                        <Text style={styles.modalMessage}>确定要删除所有日程吗？此操作无法撤销。</Text>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => setShowClearModal(false)}
                            >
                                <Text style={styles.cancelButtonText}>取消</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.deleteButton]}
                                onPress={confirmClearData}
                            >
                                <Text style={styles.deleteButtonText}>清空</Text>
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
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.full,
    },
    content: {
        flex: 1,
        padding: spacing.xl,
    },
    sectionTitle: {
        fontSize: fontSizes.sm,
        fontWeight: fontWeights.semibold,
        color: colors.textTertiary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: spacing.sm,
        marginTop: spacing.lg,
        paddingLeft: spacing.xs,
    },
    card: {
        backgroundColor: colors.bgSurface,
        borderRadius: radii.xl,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.border,
        ...shadows.sm,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.lg,
        backgroundColor: colors.bgSurface,
        ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
    },
    menuIconContainer: {
        width: 40,
        height: 40,
        borderRadius: radii.lg,
        backgroundColor: colors.interactiveBg,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    dangerIconContainer: {
        backgroundColor: colors.errorBg,
    },
    menuContent: {
        flex: 1,
    },
    menuTitle: {
        fontSize: fontSizes.md,
        fontWeight: fontWeights.medium,
        color: colors.textPrimary,
        marginBottom: 2,
    },
    menuSubtitle: {
        fontSize: fontSizes.sm,
        color: colors.textTertiary,
    },
    dangerText: {
        color: colors.error,
    },
    divider: {
        height: 1,
        backgroundColor: colors.border,
        marginLeft: 68, // icon container width + margin
    },
    footer: {
        alignItems: 'center',
        paddingTop: spacing['3xl'],
        paddingBottom: spacing['5xl'],
    },
    appName: {
        fontSize: fontSizes.lg,
        fontWeight: fontWeights.semibold,
        color: colors.textSecondary,
    },
    version: {
        fontSize: fontSizes.sm,
        color: colors.textMuted,
        marginTop: spacing.xs,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    modalContent: {
        width: '100%',
        maxWidth: 320,
        backgroundColor: colors.bgSurface,
        borderRadius: radii.xl,
        padding: spacing['2xl'],
        alignItems: 'center',
        ...shadows.lg,
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: radii.full,
        backgroundColor: `${colors.success}15`,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.lg,
    },
    errorIconContainer: {
        backgroundColor: `${colors.error}15`,
    },
    modalTitle: {
        fontSize: fontSizes.xl,
        fontWeight: fontWeights.bold,
        color: colors.textPrimary,
        marginBottom: spacing.xs,
    },
    modalMessage: {
        fontSize: fontSizes.md,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: spacing.xl,
    },
    modalButton: {
        width: '100%',
        paddingVertical: spacing.md,
        backgroundColor: colors.interactive,
        borderRadius: radii.lg,
        alignItems: 'center',
    },
    modalButtonText: {
        fontSize: fontSizes.md,
        fontWeight: fontWeights.semibold,
        color: '#fff',
    },
    modalActions: {
        flexDirection: 'row',
        width: '100%',
        gap: spacing.md,
    },
    cancelButton: {
        flex: 1,
        backgroundColor: colors.bgSurface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    deleteButton: {
        flex: 1,
        backgroundColor: colors.error,
    },
    cancelButtonText: {
        fontSize: fontSizes.md,
        fontWeight: fontWeights.semibold,
        color: colors.textPrimary,
    },
    deleteButtonText: {
        fontSize: fontSizes.md,
        fontWeight: fontWeights.semibold,
        color: '#fff',
    },
});

export default SettingsScreen;

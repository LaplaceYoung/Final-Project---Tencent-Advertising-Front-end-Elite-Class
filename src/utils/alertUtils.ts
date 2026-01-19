/**
 * 跨平台 Alert 工具
 * Web 平台使用 window.confirm, Native 使用 Alert.alert
 */

import { Alert, Platform } from 'react-native';

interface AlertButton {
    text: string;
    style?: 'default' | 'cancel' | 'destructive';
    onPress?: () => void;
}

/**
 * 显示确认对话框 (跨平台)
 */
export const showConfirm = (
    title: string,
    message: string,
    onConfirm: () => void,
    confirmText: string = '确定',
    cancelText: string = '取消'
): void => {
    if (Platform.OS === 'web') {
        // Web 平台使用 confirm
        const result = window.confirm(`${title}\n\n${message}`);
        if (result) {
            onConfirm();
        }
    } else {
        // Native 平台使用 Alert.alert
        Alert.alert(title, message, [
            { text: cancelText, style: 'cancel' },
            { text: confirmText, style: 'destructive', onPress: onConfirm },
        ]);
    }
};

/**
 * 显示提示信息 (跨平台)
 */
export const showAlert = (title: string, message?: string): void => {
    if (Platform.OS === 'web') {
        window.alert(message ? `${title}\n\n${message}` : title);
    } else {
        Alert.alert(title, message);
    }
};

/**
 * CalendarApp - 日历应用入口
 * 腾讯青科实训营作业
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import CalendarView from './src/components/CalendarView';
import {
  requestNotificationPermission,
  addNotificationResponseListener,
} from './src/services/notificationService';

export default function App() {
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    // 请求通知权限
    requestNotificationPermission();

    // 监听通知点击
    const subscription = addNotificationResponseListener((response) => {
      const eventId = response.notification.request.content.data?.eventId;
      if (eventId) {
        console.log('用户点击了通知, 事件ID:', eventId);
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // 刷新日历数据
  const handleDataChange = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAF9" />
      {/* 日历视图 - 已包含完整导航 */}
      <CalendarView key={refreshKey} onEventChange={handleDataChange} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAF9',
  },
});

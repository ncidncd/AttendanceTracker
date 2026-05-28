import { format } from 'date-fns';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useClock } from '../hooks/useClock';

export default function HeaderClock({ todayKey, todayRecord }) {
  const now = useClock();

  const status = useMemo(() => {
    if (todayRecord?.timeOutAt) return { text: 'Done', style: styles.statusDone };
    if (todayRecord?.timeInAt) return { text: 'Working', style: styles.statusWorking };
    return { text: 'Not started', style: styles.statusPending };
  }, [todayRecord]);

  return (
    <View style={styles.header}>
      <Text style={styles.dateText}>{format(now, 'EEEE, MMMM d')}</Text>
      <Text style={styles.timeText}>{format(now, 'HH:mm')}</Text>
      <Text style={styles.subText}>Today: {todayKey}</Text>
      <Text style={[styles.statusText, status.style]}>{status.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 10,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  timeText: {
    marginTop: 4,
    fontSize: 44,
    fontWeight: '900',
    color: '#111',
  },
  subText: {
    marginTop: 2,
    color: '#666',
  },
  statusText: {
    marginTop: 10,
    fontWeight: '800',
  },
  statusDone: { color: '#2ecc71' },
  statusWorking: { color: '#007AFF' },
  statusPending: { color: '#999' },
});

import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { isValidHHMM } from '../utils/validation.utils';

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const PADDING = (ITEM_HEIGHT * (VISIBLE_ITEMS - 1)) / 2;

function pad2(n) {
  return String(n).padStart(2, '0');
}

export default function TimePickerModal({ visible, initialValue, onCancel, onConfirm, onClear, clearable }) {
  const hourListRef = useRef(null);
  const minuteListRef = useRef(null);

  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);

  const hourOptions = useMemo(() => Array.from({ length: 24 }, (_, i) => pad2(i)), []);
  const minuteOptions = useMemo(() => Array.from({ length: 60 }, (_, i) => pad2(i)), []);

  useEffect(() => {
    if (!visible) return;
    let h = hour;
    let m = minute;
    if (isValidHHMM(initialValue)) {
      const [hh, mm] = String(initialValue).split(':').map((x) => Number(x));
      if (Number.isFinite(hh)) h = Math.min(23, Math.max(0, hh));
      if (Number.isFinite(mm)) m = Math.min(59, Math.max(0, mm));
    }
    setHour(h);
    setMinute(m);

    // Added on 2026-06-15: position the wheel when the modal opens, without re-snapping during scroll.
    const timer = setTimeout(() => {
      try {
        hourListRef.current?.scrollToIndex({ index: h, animated: false });
        minuteListRef.current?.scrollToIndex({ index: m, animated: false });
      } catch {}
    }, 50);
    return () => clearTimeout(timer);
  }, [visible, initialValue]);

  const onHourMomentumEnd = (e) => {
    const y = e?.nativeEvent?.contentOffset?.y ?? 0;
    const idx = Math.round(y / ITEM_HEIGHT);
    setHour(Math.min(23, Math.max(0, idx)));
  };

  const onMinuteMomentumEnd = (e) => {
    const y = e?.nativeEvent?.contentOffset?.y ?? 0;
    const idx = Math.round(y / ITEM_HEIGHT);
    setMinute(Math.min(59, Math.max(0, idx)));
  };

  // Added on 2026-06-11: track selection during scroll so the wheel also works on web (no momentum events).
  const onHourScroll = (e) => {
    const y = e?.nativeEvent?.contentOffset?.y ?? 0;
    const idx = Math.min(23, Math.max(0, Math.round(y / ITEM_HEIGHT)));
    setHour((prev) => (prev === idx ? prev : idx));
  };

  const onMinuteScroll = (e) => {
    const y = e?.nativeEvent?.contentOffset?.y ?? 0;
    const idx = Math.min(59, Math.max(0, Math.round(y / ITEM_HEIGHT)));
    setMinute((prev) => (prev === idx ? prev : idx));
  };

  // Commented on 2026-06-11: removed the web-only HH:mm text input so editing uses the time wheel on all platforms.
  // if (Platform.OS === 'web') {
  //   return (
  //     <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onCancel}>
  //       ... HH:mm TextInput ...
  //     </Modal>
  //   );
  // }

  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Select time</Text>
          <View style={styles.wheelRow}>
            <View style={styles.wheelColumn}>
              <FlatList
                ref={hourListRef}
                data={hourOptions}
                keyExtractor={(item) => item}
                style={{ height: ITEM_HEIGHT * VISIBLE_ITEMS }}
                contentContainerStyle={{ paddingVertical: PADDING }}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                getItemLayout={(_, index) => ({ length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index })}
                initialScrollIndex={hour}
                onScroll={onHourScroll}
                scrollEventThrottle={16}
                onMomentumScrollEnd={onHourMomentumEnd}
                onScrollToIndexFailed={(info) => {
                  const offset = (info?.averageItemLength || ITEM_HEIGHT) * (info?.index || 0);
                  setTimeout(() => hourListRef.current?.scrollToOffset({ offset, animated: false }), 0);
                }}
                renderItem={({ item, index }) => (
                  <Pressable
                    style={styles.wheelItem}
                    onPress={() => {
                      setHour(index);
                      hourListRef.current?.scrollToIndex({ index, animated: true });
                    }}
                  >
                    <Text style={[styles.wheelItemText, index === hour && styles.wheelItemTextSelected]}>{item}</Text>
                  </Pressable>
                )}
              />
            </View>
            <Text style={styles.wheelSeparator}>:</Text>
            <View style={styles.wheelColumn}>
              <FlatList
                ref={minuteListRef}
                data={minuteOptions}
                keyExtractor={(item) => item}
                style={{ height: ITEM_HEIGHT * VISIBLE_ITEMS }}
                contentContainerStyle={{ paddingVertical: PADDING }}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                getItemLayout={(_, index) => ({ length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index })}
                initialScrollIndex={minute}
                onScroll={onMinuteScroll}
                scrollEventThrottle={16}
                onMomentumScrollEnd={onMinuteMomentumEnd}
                onScrollToIndexFailed={(info) => {
                  const offset = (info?.averageItemLength || ITEM_HEIGHT) * (info?.index || 0);
                  setTimeout(() => minuteListRef.current?.scrollToOffset({ offset, animated: false }), 0);
                }}
                renderItem={({ item, index }) => (
                  <Pressable
                    style={styles.wheelItem}
                    onPress={() => {
                      setMinute(index);
                      minuteListRef.current?.scrollToIndex({ index, animated: true });
                    }}
                  >
                    <Text style={[styles.wheelItemText, index === minute && styles.wheelItemTextSelected]}>{item}</Text>
                  </Pressable>
                )}
              />
            </View>
            <View
              pointerEvents="none"
              style={[
                styles.wheelOverlay,
                { top: ITEM_HEIGHT * ((VISIBLE_ITEMS - 1) / 2), height: ITEM_HEIGHT },
              ]}
            />
          </View>

          <View style={styles.actions}>
            <Pressable style={styles.button} onPress={onCancel}>
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
            {clearable ? (
              <Pressable style={styles.button} onPress={onClear}>
                <Text style={styles.buttonText}>Clear</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={[styles.button, styles.buttonPrimary]}
              onPress={() => onConfirm?.(`${pad2(hour)}:${pad2(minute)}`)}
            >
              <Text style={styles.buttonPrimaryText}>OK</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    padding: 20,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    maxHeight: '85%',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#333',
  },
  wheelRow: {
    marginTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    position: 'relative',
  },
  wheelColumn: {
    width: 96,
  },
  wheelSeparator: {
    fontSize: 18,
    fontWeight: '900',
    color: '#333',
    marginHorizontal: 6,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelItemText: {
    fontSize: 18,
    color: '#999',
    fontWeight: '700',
  },
  wheelItemTextSelected: {
    color: '#333',
  },
  wheelOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#007AFF',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  button: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#f1f1f1',
  },
  buttonPrimary: {
    backgroundColor: '#007AFF',
  },
  buttonText: {
    color: '#333',
    fontWeight: '800',
  },
  buttonPrimaryText: {
    color: '#fff',
    fontWeight: '800',
  },
});

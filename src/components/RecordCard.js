import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { formatTimeFromISO } from '../utils/time.utils';

export default function RecordCard({ record, onEdit, onDelete, disabled }) {
  if (!record) return null;

  const title = `${record.date} (${record.dayOfWeek || ''})`;
  const timeInText = formatTimeFromISO(record.timeInAt) || '--:--';
  const timeOutText = record.timeOutAt ? formatTimeFromISO(record.timeOutAt) || '--:--' : '--:--';
  const inLoc = record.location?.in ?  String(record.location.in) : '';
  const outLoc = record.location?.out ? String(record.location.out) : '';
  const locationMismatch = !!inLoc && !!outLoc && inLoc !== outLoc;

  const gpsText =
    record.gps && typeof record.gps.lat === 'number' && typeof record.gps.lng === 'number'
      ? `${record.gps.lat.toFixed(5)}, ${record.gps.lng.toFixed(5)}`
      : null;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.sub}>{`IN ${timeInText}${inLoc ? ` @ ${inLoc}` : ''}`}</Text>
          <Text style={[styles.sub, locationMismatch && styles.subWarn]}>
            {`OUT ${timeOutText}${outLoc ? ` @ ${outLoc}` : ''}`}
          </Text>
          {gpsText ? <Text style={styles.gps}>GPS: {gpsText}</Text> : null}
        </View>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.smallButton} onPress={() => onEdit?.(record)} disabled={disabled}>
            <Text style={styles.smallButtonText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.smallButton, styles.smallButtonDanger]}
            onPress={() => onDelete?.(record)}
            disabled={disabled}
          >
            <Text style={styles.smallButtonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#eee',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  title: {
    fontSize: 14,
    fontWeight: '900',
    color: '#222',
  },
  sub: {
    marginTop: 6,
    color: '#444',
    fontWeight: '700',
  },
  subWarn: {
    color: '#d35400',
  },
  gps: {
    marginTop: 6,
    color: '#666',
  },
  actions: {
    gap: 10,
    alignItems: 'flex-end',
  },
  smallButton: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#007AFF',
    minWidth: 70,
    alignItems: 'center',
  },
  smallButtonDanger: {
    backgroundColor: '#ff3b30',
  },
  smallButtonText: {
    color: '#fff',
    fontWeight: '900',
  },
});

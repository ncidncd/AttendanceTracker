import { FlatList, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { formatDateTimeFromISO, formatTimeFromISO } from '../utils/time.utils';

function DeletedCard({ item, disabled, onRestore, onPurge }) {
  if (!item) return null;
  const deletedAtText = formatDateTimeFromISO(item.deletedAt);
  const timeInText = formatTimeFromISO(item.timeInAt) || '--:--';
  const timeOutText = item.timeOutAt ? formatTimeFromISO(item.timeOutAt) || '--:--' : '--:--';
  const inLoc = item.location?.in ? String(item.location.in) : '';
  const outLoc = item.location?.out ? String(item.location.out) : '';

  return (
    <View style={styles.deletedCard}>
      <View style={styles.deletedRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.deletedTitle}>{item.date || '-'}</Text>
          <Text style={styles.deletedSub}>{`IN ${timeInText}${inLoc ? ` @ ${inLoc}` : ''}`}</Text>
          <Text style={styles.deletedSub}>{`OUT ${timeOutText}${outLoc ? ` @ ${outLoc}` : ''}`}</Text>
          {deletedAtText ? <Text style={styles.deletedMeta}>Deleted at: {deletedAtText}</Text> : null}
        </View>
        <View style={styles.deletedActions}>
          <TouchableOpacity
            style={[styles.restoreButton, disabled && styles.restoreButtonDisabled]}
            onPress={() => onRestore?.(item)}
            disabled={disabled}
          >
            <Text style={styles.restoreButtonText}>Restore</Text>
          </TouchableOpacity>
          {onPurge ? (
            <TouchableOpacity
              style={[styles.restoreButton, styles.purgeButton, disabled && styles.restoreButtonDisabled]}
              onPress={() => onPurge?.(item)}
              disabled={disabled}
            >
              <Text style={styles.restoreButtonText}>Purge</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export default function RecycleBinModal({ visible, records, disabled, onClose, onRestore, onPurge }) {
  const list = Array.isArray(records) ? records : [];
  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Restore deleted records (within 30 days)</Text>
          <Text style={styles.sub}>Note: records older than 30 days are automatically removed.</Text>
          {list.length === 0 ? (
            <Text style={styles.empty}>No records to restore.</Text>
          ) : (
            <FlatList
              data={list}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <DeletedCard item={item} disabled={disabled} onRestore={onRestore} onPurge={onPurge} />
              )}
              showsVerticalScrollIndicator={false}
            />
          )}
          <View style={styles.actions}>
            <Pressable style={styles.button} onPress={onClose} disabled={disabled}>
              <Text style={styles.buttonText}>Close</Text>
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
  sub: {
    marginTop: 6,
    marginBottom: 12,
    color: '#666',
  },
  empty: {
    paddingVertical: 16,
    textAlign: 'center',
    color: '#666',
  },
  deletedCard: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  deletedRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  deletedActions: {
    gap: 10,
    alignItems: 'flex-end',
  },
  deletedTitle: {
    fontWeight: '900',
    color: '#222',
  },
  deletedSub: {
    marginTop: 6,
    color: '#444',
    fontWeight: '700',
  },
  deletedMeta: {
    marginTop: 6,
    color: '#666',
  },
  restoreButton: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#2ecc71',
    minWidth: 70,
    alignItems: 'center',
  },
  purgeButton: {
    backgroundColor: '#111',
  },
  restoreButtonDisabled: { opacity: 0.6 },
  restoreButtonText: {
    color: '#fff',
    fontWeight: '900',
  },
  actions: {
    marginTop: 14,
  },
  button: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#f1f1f1',
  },
  buttonText: {
    color: '#333',
    fontWeight: '800',
  },
});

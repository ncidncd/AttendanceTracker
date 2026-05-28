import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { addDaysToDateKey, formatTimeFromISO, hhmmToISO } from '../utils/time.utils';
import { isValidHHMM } from '../utils/validation.utils';
import { confirmAction, showInfo } from '../utils/dialog.utils';
import TimePickerModal from './TimePickerModal';

export default function EditRecordModal({ visible, record, quickLocations, disabled, onClose, onSave }) {
  const [draftTimeIn, setDraftTimeIn] = useState('');
  const [draftTimeOut, setDraftTimeOut] = useState('');
  const [draftInLoc, setDraftInLoc] = useState('');
  const [draftOutLoc, setDraftOutLoc] = useState('');
  const [pickerField, setPickerField] = useState(null);

  useEffect(() => {
    if (!visible || !record) return;
    setDraftTimeIn(formatTimeFromISO(record.timeInAt) || '');
    setDraftTimeOut(record.timeOutAt ? formatTimeFromISO(record.timeOutAt) || '' : '');
    setDraftInLoc(record.location?.in ? String(record.location.in) : '');
    setDraftOutLoc(record.location?.out ? String(record.location.out) : '');
  }, [visible, record]);

  const initialPickerValue = useMemo(() => {
    if (!pickerField) return '';
    return pickerField === 'timeIn' ? draftTimeIn : draftTimeOut;
  }, [pickerField, draftTimeIn, draftTimeOut]);

  const applyPickerValue = (value) => {
    if (pickerField === 'timeIn') setDraftTimeIn(value);
    else if (pickerField === 'timeOut') setDraftTimeOut(value);
    setPickerField(null);
  };

  const clearTimeOut = () => {
    setDraftTimeOut('');
    setDraftOutLoc('');
    setPickerField(null);
  };

  const save = () => {
    if (!record) return;
    const inTime = String(draftTimeIn || '').trim();
    const outTime = String(draftTimeOut || '').trim();
    if (!isValidHHMM(inTime)) return showInfo('Tip', 'Please enter Time-In as HH:mm.');
    if (outTime && !isValidHHMM(outTime)) return showInfo('Tip', 'Please enter Time-Out as HH:mm.');

    const timeInAt = hhmmToISO(record.date, inTime);
    let timeOutAt = outTime ? hhmmToISO(record.date, outTime) || null : null;
    if (timeOutAt && timeInAt) {
      const inMs = Date.parse(String(timeInAt));
      const outMs = Date.parse(String(timeOutAt));
      if (Number.isFinite(inMs) && Number.isFinite(outMs) && outMs < inMs) {
        const nextDate = addDaysToDateKey(record.date, 1);
        timeOutAt = nextDate ? hhmmToISO(nextDate, outTime) || timeOutAt : timeOutAt;
      }
    }
    const inLoc = String(draftInLoc || '').trim();
    const outLoc = String(draftOutLoc || '').trim();

    const patch = {
      timeInAt,
      timeOutAt,
      location: {
        in: inLoc,
        out: timeOutAt ? (outLoc || null) : null,
      },
    };

    const outFinal = patch.location.out ? String(patch.location.out).trim() : '';
    if (patch.timeOutAt && inLoc && outFinal && inLoc !== outFinal) {
      // Commented on 2026-05-25: Alert button callbacks were unreliable in Web/PWA, so mismatched locations could not be saved.
      // Alert.alert(
      //   'Location mismatch',
      //   `Time-In: ${inLoc}\nTime-Out: ${outFinal}\n\nSave anyway?`,
      //   [
      //     { text: 'Cancel', style: 'cancel' },
      //     { text: 'Save', style: 'destructive', onPress: () => onSave?.(record.id, patch) },
      //   ]
      // );
      // return;
      return confirmAction({
        title: 'Location mismatch',
        message: `Time-In: ${inLoc}\nTime-Out: ${outFinal}\n\nSave anyway?`,
        confirmText: 'Confirm',
        destructive: true,
        onConfirm: () => onSave?.(record.id, patch),
      });
    }

    onSave?.(record.id, patch);
  };

  return (
    <>
      <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onClose}>
        <View style={styles.backdrop}>
          <View style={styles.card}>
            <Text style={styles.title}>Edit record</Text>
            {record ? (
              <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <Text style={styles.subTitle}>
                  {record.date} ({record.dayOfWeek || ''})
                </Text>

                <Text style={styles.label}>Time-In (HH:mm)</Text>
                <TouchableOpacity
                  style={[styles.pickerField, disabled && styles.pickerFieldDisabled]}
                  onPress={() => setPickerField('timeIn')}
                  disabled={disabled}
                >
                  <Text style={styles.pickerText}>{draftTimeIn || '--:--'}</Text>
                </TouchableOpacity>

                <Text style={styles.label}>Time-Out (HH:mm, optional)</Text>
                <TouchableOpacity
                  style={[styles.pickerField, disabled && styles.pickerFieldDisabled]}
                  onPress={() => setPickerField('timeOut')}
                  disabled={disabled}
                >
                  <Text style={styles.pickerText}>{draftTimeOut || '--:--'}</Text>
                </TouchableOpacity>

                <Text style={styles.label}>Time-In location</Text>
                <TextInput
                  value={draftInLoc}
                  onChangeText={setDraftInLoc}
                  style={styles.input}
                  editable={!disabled}
                />

                <Text style={styles.label}>Time-Out location (when Time-Out is set)</Text>
                <TextInput
                  value={draftOutLoc}
                  onChangeText={setDraftOutLoc}
                  style={styles.input}
                  editable={!disabled && !!draftTimeOut}
                />

                <Text style={styles.label}>Quick fill</Text>
                <View style={styles.locationRow}>
                  {(Array.isArray(quickLocations) ? quickLocations : []).map((loc) => (
                    <TouchableOpacity
                      key={loc}
                      style={styles.locationButton}
                      onPress={() => {
                        setDraftInLoc((p) => (p ? p : loc));
                        setDraftOutLoc((p) => (draftTimeOut ? (p ? p : loc) : p));
                      }}
                      disabled={disabled}
                    >
                      <Text style={styles.locationText}>{loc}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.actions}>
                  <Pressable style={styles.button} onPress={onClose} disabled={disabled}>
                    <Text style={styles.buttonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.button, styles.buttonPrimary, disabled && styles.buttonDisabled]}
                    onPress={save}
                    disabled={disabled}
                  >
                    <Text style={styles.buttonPrimaryText}>Save</Text>
                  </Pressable>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      <TimePickerModal
        visible={!!pickerField}
        initialValue={initialPickerValue}
        clearable={pickerField === 'timeOut' && !!draftTimeOut}
        onCancel={() => setPickerField(null)}
        onClear={clearTimeOut}
        onConfirm={applyPickerValue}
      />
    </>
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
  subTitle: {
    marginTop: 6,
    marginBottom: 12,
    color: '#666',
    fontWeight: '700',
  },
  content: {
    paddingTop: 12,
    gap: 10,
  },
  label: {
    fontWeight: '800',
    color: '#333',
  },
  pickerField: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  pickerFieldDisabled: { opacity: 0.6 },
  pickerText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#333',
  },
  input: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  locationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  locationButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#f2f2f2',
    borderRadius: 999,
  },
  locationText: {
    fontWeight: '800',
    color: '#333',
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
  buttonDisabled: { opacity: 0.6 },
  buttonText: {
    color: '#333',
    fontWeight: '800',
  },
  buttonPrimaryText: {
    color: '#fff',
    fontWeight: '800',
  },
});

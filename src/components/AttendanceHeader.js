import { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import HeaderClock from './HeaderClock';
import RecordCard from './RecordCard';
import TimePickerModal from './TimePickerModal';
import { confirmAction, showInfo } from '../utils/dialog.utils';

export default function AttendanceHeader({
  todayKey,
  activeRecord,
  quickLocations,
  deletedCount,
  isBusy,
  settings,
  derived,
  addTimeIn,
  addTimeOut,
  updateReminder,
  enableReminders,
  disableReminders,
  onOpenEdit,
  onDelete,
  onOpenRecycle,
}) {
  const [locationInput, setLocationInput] = useState('');
  const [timePickerField, setTimePickerField] = useState(null);

  const handleTimeIn = async () => {
    const loc = String(locationInput || '').trim();
    if (!loc) return showInfo('Tip', 'Please enter a location.');
    const res = await addTimeIn(loc);
    if (res?.ok) return showInfo('Success', 'Time-In saved.');
    if (res?.reason === 'already_time_in') return showInfo('Tip', 'You already did Time-In today.');
    if (res?.reason === 'open_record_exists') return showInfo('Tip', 'You have an open record. Please Time-Out or edit it first.');
    return showInfo('Tip', 'Time-In failed. Please try again.');
  };

  const handleTimeOut = async () => {
    const loc = String(locationInput || '').trim();
    if (!loc) return showInfo('Tip', 'Please enter a location.');

    const inLoc = activeRecord?.location?.in ? String(activeRecord.location.in).trim() : '';
    const isOpen = !!activeRecord?.timeInAt && !activeRecord?.timeOutAt;

    const perform = async () => {
      const res = await addTimeOut(loc);
      if (res?.ok) return showInfo('Success', 'Time-Out saved.');
      if (res?.reason === 'missing_time_in') return showInfo('Tip', 'No open Time-In record found.');
      if (res?.reason === 'already_time_out') return showInfo('Tip', 'This record is already Time-Out.');
      return showInfo('Tip', 'Time-Out failed. Please try again.');
    };

    if (isOpen && inLoc && inLoc !== loc) {
      // Commented on 2026-05-25: Alert button callbacks were unreliable in Web/PWA, so different Time-Out locations could not continue.
      // return Alert.alert(
      //   'Location mismatch',
      //   `Time-In: ${inLoc}\nTime-Out: ${loc}\n\nContinue anyway?`,
      //   [
      //     { text: 'Cancel', style: 'cancel' },
      //     { text: 'Continue', style: 'destructive', onPress: perform },
      //   ]
      // );
      return confirmAction({
        title: 'Location mismatch',
        message: `Time-In: ${inLoc}\nTime-Out: ${loc}\n\nContinue anyway?`,
        confirmText: 'Confirm',
        destructive: true,
        onConfirm: perform,
      });
    }

    return perform();
  };

  return (
    <View>
      <HeaderClock todayKey={todayKey} todayRecord={activeRecord} />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location (editable)</Text>
        <TextInput
          value={locationInput}
          onChangeText={setLocationInput}
          placeholder="e.g. RLIC / 121 / WFH / custom"
          style={styles.input}
          editable={!isBusy}
        />
        <Text style={styles.hint}>Tap a quick option to fill.</Text>
        <View style={styles.locationRow}>
          {(Array.isArray(quickLocations) ? quickLocations : []).map((loc) => (
            <TouchableOpacity
              key={loc}
              style={styles.locationButton}
              onPress={() => setLocationInput(loc)}
              disabled={isBusy}
            >
              <Text style={styles.locationText}>{loc}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.section, styles.actionRow]}>
        <TouchableOpacity style={[styles.actionButton, styles.timeIn]} onPress={handleTimeIn} disabled={isBusy}>
          <Text style={styles.actionText}>TIME IN</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionButton, styles.timeOut]} onPress={handleTimeOut} disabled={isBusy}>
          <Text style={styles.actionText}>TIME OUT</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Daily reminders</Text>
        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Start</Text>
            <TouchableOpacity
              style={[styles.pickerField, isBusy && styles.pickerFieldDisabled]}
              onPress={() => setTimePickerField('start')}
              disabled={isBusy}
            >
              <Text style={styles.pickerText}>{settings.reminder.start}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>End</Text>
            <TouchableOpacity
              style={[styles.pickerField, isBusy && styles.pickerFieldDisabled]}
              onPress={() => setTimePickerField('end')}
              disabled={isBusy}
            >
              <Text style={styles.pickerText}>{settings.reminder.end}</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.primaryButton, isBusy && styles.primaryButtonDisabled]}
            onPress={async () => {
              const res = await enableReminders();
              if (res?.ok) showInfo('Success', 'Reminders saved and enabled.');
              else showInfo('Tip', 'Notification permission is not granted.');
            }}
            disabled={isBusy}
          >
            <Text style={styles.primaryButtonText}>Save & enable</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.secondaryButton,
              (!derived.reminderEnabled && derived.scheduledCount === 0) || isBusy ? styles.secondaryButtonDisabled : null,
            ]}
            onPress={async () => {
              const res = await disableReminders();
              if (res?.ok) showInfo('Success', 'Reminders disabled.');
            }}
            disabled={(!derived.reminderEnabled && derived.scheduledCount === 0) || isBusy}
          >
            <Text style={styles.secondaryButtonText}>Disable</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.hint}>{settings.reminderEnabled ? 'Reminders enabled.' : 'Reminders disabled.'}</Text>
        {/* Commented on 2026-05-21: previous note only covered Expo Go and did not explain PWA reminder limits. */}
        {/* <Text style={styles.hint}>Note: Expo Go has limitations. Use a dev build for full testing.</Text> */}
        <Text style={styles.hint}>
          {Platform.OS === 'web'
            ? 'PWA reminder works best while the app is open. iPhone background notifications are limited.'
            : 'Note: Expo Go has limitations. Use a dev build for full testing.'}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Today</Text>
        {activeRecord ? (
          <View style={{ marginTop: 12 }}>
            <RecordCard record={activeRecord} onEdit={onOpenEdit} onDelete={onDelete} disabled={isBusy} />
          </View>
        ) : (
          <Text style={styles.empty}>No record yet.</Text>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.recycleRow}>
          <Text style={styles.sectionTitle}>History (newest first)</Text>
          <View style={styles.recycleRight}>
            <Text style={styles.recycleText}>Deleted: {Number(deletedCount) || 0}</Text>
            <TouchableOpacity
              style={[styles.recycleButton, ((Number(deletedCount) || 0) === 0 || isBusy) && styles.recycleButtonDisabled]}
              onPress={onOpenRecycle}
              disabled={(Number(deletedCount) || 0) === 0 || isBusy}
            >
              <Text style={styles.recycleButtonText}>Restore</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <TimePickerModal
        visible={!!timePickerField}
        initialValue={timePickerField ? settings.reminder[timePickerField] : ''}
        onCancel={() => setTimePickerField(null)}
        onConfirm={async (value) => {
          const part = timePickerField;
          setTimePickerField(null);
          if (!part) return;
          await updateReminder(part, value);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#333' },
  input: {
    marginTop: 10,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  hint: { marginTop: 8, color: '#666' },
  locationRow: { marginTop: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  locationButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#eee',
  },
  locationText: { fontWeight: '900', color: '#333' },
  actionRow: { flexDirection: 'row', gap: 12 },
  actionButton: { flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  timeIn: { backgroundColor: '#2ecc71' },
  timeOut: { backgroundColor: '#3498db' },
  actionText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  row: { flexDirection: 'row', gap: 12, marginTop: 10 },
  field: { flex: 1 },
  label: { fontWeight: '800', color: '#333' },
  pickerField: {
    marginTop: 8,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  pickerFieldDisabled: { opacity: 0.6 },
  pickerText: { fontSize: 16, fontWeight: '800', color: '#333' },
  primaryButton: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center', backgroundColor: '#007AFF' },
  primaryButtonDisabled: { opacity: 0.6 },
  primaryButtonText: { color: '#fff', fontWeight: '900' },
  secondaryButton: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center', backgroundColor: '#f1f1f1' },
  secondaryButtonDisabled: { opacity: 0.6 },
  secondaryButtonText: { color: '#333', fontWeight: '900' },
  empty: { marginTop: 10, color: '#666' },
  recycleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recycleRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recycleText: { color: '#666', fontWeight: '800' },
  recycleButton: { borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: '#2ecc71' },
  recycleButtonDisabled: { opacity: 0.6 },
  recycleButtonText: { color: '#fff', fontWeight: '900' },
});

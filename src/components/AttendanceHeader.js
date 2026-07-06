import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import HeaderClock from './HeaderClock';
import RecordCard from './RecordCard';
import TimePickerModal from './TimePickerModal';
import { confirmAction, showInfo } from '../utils/dialog.utils';
import { useClock } from '../hooks/useClock';
import { AUTO_TIMEOUT_MAX_MINUTES, AUTO_TIMEOUT_MIN_MINUTES } from '../constants/config';
import { formatCountdown, formatDurationMinutes } from '../utils/time.utils';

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
  updateAutoTimeOut,
  setAutoTimeOut,
  onOpenEdit,
  onDelete,
  onOpenRecycle,
}) {
  const [locationInput, setLocationInput] = useState('');
  const [timePickerField, setTimePickerField] = useState(null);
  // Added on 2026-06-11: editable max work duration (minutes) used to compute the auto time-out deadline.
  const [durationInput, setDurationInput] = useState(String(derived?.autoTimeOutMinutes || ''));

  const now = useClock();

  const autoEnabled = !!derived?.autoTimeOutEnabled;
  const autoMinutes = Number(derived?.autoTimeOutMinutes) || 0;

  useEffect(() => {
    setDurationInput(String(autoMinutes || ''));
  }, [autoMinutes]);

  const isOpenRecord = !!activeRecord?.timeInAt && !activeRecord?.timeOutAt;

  const countdownMs = useMemo(() => {
    if (!isOpenRecord || !activeRecord?.autoTimeOutAt) return null;
    const deadline = Date.parse(String(activeRecord.autoTimeOutAt));
    if (!Number.isFinite(deadline)) return null;
    return deadline - now.getTime();
  }, [isOpenRecord, activeRecord, now]);

  const parseDurationMinutes = () => {
    const n = Math.round(Number(String(durationInput).trim()));
    if (!Number.isFinite(n) || n < AUTO_TIMEOUT_MIN_MINUTES || n > AUTO_TIMEOUT_MAX_MINUTES) return null;
    return n;
  };

  const handleTimeIn = async () => {
    const loc = String(locationInput || '').trim();
    if (!loc) return showInfo('Tip', 'Please enter a location.');

    // Updated on 2026-06-15: Time-In no longer starts a countdown automatically.
    // The countdown must be started manually via the "Enable auto" button.
    // Commented on 2026-06-15: previous logic auto-started the countdown at Time-In when auto was enabled.
    // let autoTimeOutAt;
    // if (autoEnabled) {
    //   const minutes = parseDurationMinutes();
    //   if (minutes == null) {
    //     return showInfo('Tip', `Please enter a valid max work duration (${AUTO_TIMEOUT_MIN_MINUTES}-${AUTO_TIMEOUT_MAX_MINUTES} minutes).`);
    //   }
    //   if (minutes !== autoMinutes) await updateAutoTimeOut?.({ durationMinutes: minutes });
    //   const base = Math.floor(Date.now() / 1000) * 1000;
    //   autoTimeOutAt = new Date(base + minutes * 60 * 1000).toISOString();
    // }

    const res = await addTimeIn(loc);
    if (res?.ok) return showInfo('Success', 'Time-In saved.');
    if (res?.reason === 'already_time_in') return showInfo('Tip', 'You already did Time-In today.');
    if (res?.reason === 'open_record_exists') return showInfo('Tip', 'You have an open record. Please Time-Out or edit it first.');
    return showInfo('Tip', 'Time-In failed. Please try again.');
  };

  // Updated on 2026-06-15: "Apply to current" only saves the max work duration number.
  // It does NOT start a countdown; it forces auto OFF (left button shows "Enable auto") and clears any
  // running countdown, so starting/pausing the countdown is solely the left button's job.
  const handleAdjustDuration = async () => {
    const minutes = parseDurationMinutes();
    if (minutes == null) {
      return showInfo('Tip', `Please enter a valid max work duration (${AUTO_TIMEOUT_MIN_MINUTES}-${AUTO_TIMEOUT_MAX_MINUTES} minutes).`);
    }
    const res = await updateAutoTimeOut?.({ durationMinutes: minutes, enabled: false });
    if (!res?.ok) return showInfo('Tip', 'Update failed. Please try again.');

    if (isOpenRecord && activeRecord?.id) {
      await setAutoTimeOut?.(activeRecord.id, null);
    }
    return showInfo('Success', 'Duration saved. Tap "Enable auto" to start the countdown.');
  };

  // Added on 2026-06-11: turn off the countdown for the current open record (manual Time-Out only).
  const handleCancelCountdown = async () => {
    if (!isOpenRecord || !activeRecord?.id) return;
    const res = await setAutoTimeOut?.(activeRecord.id, null);
    if (res?.ok) return showInfo('Success', 'Countdown canceled. Please Time-Out manually.');
    return showInfo('Tip', 'Update failed. Please try again.');
  };

  // Updated on 2026-06-15: toggling auto also syncs the current open record's countdown so the
  // "Time left" box appears/disappears immediately and the record is not auto-closed while disabled.
  const handleToggleAuto = async () => {
    const nextEnabled = !autoEnabled;
    const res = await updateAutoTimeOut?.({ enabled: nextEnabled });
    if (!res?.ok) return showInfo('Tip', 'Update failed. Please try again.');

    if (isOpenRecord && activeRecord?.id) {
      if (!nextEnabled) {
        await setAutoTimeOut?.(activeRecord.id, null);
      } else {
        const minutes = parseDurationMinutes();
        if (minutes != null) {
          const base = Math.floor(Date.now() / 1000) * 1000;
          const nextDeadline = new Date(base + minutes * 60 * 1000).toISOString();
          await setAutoTimeOut?.(activeRecord.id, nextDeadline);
        }
      }
    }

    return showInfo('Success', nextEnabled ? 'Auto Time-Out enabled.' : 'Auto Time-Out disabled.');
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

      {/* Added on 2026-06-11: auto Time-Out countdown and max work duration. */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Auto Time-Out</Text>
        <Text style={styles.hint}>
          If you forget to Time-Out, the record is auto-closed when the countdown reaches 0.
        </Text>

        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Max work duration (minutes)</Text>
            <TextInput
              value={durationInput}
              onChangeText={setDurationInput}
              placeholder="e.g. 600"
              keyboardType="number-pad"
              inputMode="numeric"
              style={styles.input}
              editable={!isBusy}
            />
            <Text style={styles.hint}>{`= ${formatDurationMinutes(parseDurationMinutes() ?? autoMinutes)}`}</Text>
          </View>
        </View>

        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.primaryButton, isBusy && styles.primaryButtonDisabled]}
            onPress={handleToggleAuto}
            disabled={isBusy}
          >
            <Text style={styles.primaryButtonText}>{autoEnabled ? 'Disable auto' : 'Enable auto'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryButton, styles.applyButton, (!isOpenRecord || isBusy) && styles.applyButtonDisabled]}
            onPress={handleAdjustDuration}
            disabled={!isOpenRecord || isBusy}
          >
            <Text style={styles.primaryButtonText}>Apply to current</Text>
          </TouchableOpacity>
        </View>

        {isOpenRecord ? (
          countdownMs != null ? (
            <View style={styles.countdownBox}>
              <Text style={styles.countdownLabel}>Time left until auto Time-Out</Text>
              <Text style={styles.countdownValue}>{formatCountdown(countdownMs)}</Text>
              <TouchableOpacity
                style={[styles.linkButton, isBusy && styles.secondaryButtonDisabled]}
                onPress={handleCancelCountdown}
                disabled={isBusy}
              >
                <Text style={styles.linkButtonText}>Cancel countdown (manual Time-Out)</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.hint}>Countdown is off for the current record. Time-Out manually, or tap "Enable auto" to start it.</Text>
          )
        ) : (
          <Text style={styles.hint}>Time-In does not start the countdown. After Time-In, tap "Enable auto" to start it.</Text>
        )}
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
              styles.disableReminderButton,
              (!derived.reminderEnabled && derived.scheduledCount === 0) || isBusy ? styles.disableReminderButtonDisabled : null,
            ]}
            onPress={async () => {
              const res = await disableReminders();
              if (res?.ok) showInfo('Success', 'Reminders disabled.');
            }}
            disabled={(!derived.reminderEnabled && derived.scheduledCount === 0) || isBusy}
          >
            <Text style={styles.primaryButtonText}>Disable</Text>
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
  applyButton: { backgroundColor: '#16a34a' },
  applyButtonDisabled: { backgroundColor: '#0f7a3a' },
  disableReminderButton: { backgroundColor: '#7f1d1d' },
  disableReminderButtonDisabled: { backgroundColor: '#5f1515' },
  secondaryButtonDisabled: { opacity: 0.6 },
  secondaryButtonText: { color: '#333', fontWeight: '900' },
  countdownBox: {
    marginTop: 12,
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#eef6ff',
    borderWidth: 1,
    borderColor: '#cfe4ff',
  },
  countdownLabel: { color: '#3a5a78', fontWeight: '800' },
  countdownValue: { marginTop: 6, color: '#0a3d62', fontSize: 28, fontWeight: '900' },
  linkButton: { marginTop: 10, alignSelf: 'flex-start' },
  linkButtonText: { color: '#007AFF', fontWeight: '900' },
  empty: { marginTop: 10, color: '#666' },
  recycleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recycleRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recycleText: { color: '#666', fontWeight: '800' },
  recycleButton: { borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: '#2ecc71' },
  recycleButtonDisabled: { opacity: 0.6 },
  recycleButtonText: { color: '#fff', fontWeight: '900' },
});

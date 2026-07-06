import { useMemo, useState } from 'react';
import { SafeAreaView, StatusBar, StyleSheet } from 'react-native';
import AttendanceHeader from '../components/AttendanceHeader';
import EditRecordModal from '../components/EditRecordModal';
import RecordList from '../components/RecordList';
import RecycleBinModal from '../components/RecycleBinModal';
import { useRecords } from '../hooks/useRecords';
import { useSettings } from '../hooks/useSettings';
import { DialogHost, confirmAction, showInfo } from '../utils/dialog.utils';

const DEFAULT_LOCATIONS = ['RLIC', '121', 'WFH'];

function getTopLocations(records, limit) {
  const list = Array.isArray(records) ? records : [];
  const counts = new Map();
  for (const r of list) {
    const inLoc = r?.location?.in ? String(r.location.in).trim() : '';
    const outLoc = r?.location?.out ? String(r.location.out).trim() : '';
    for (const loc of [inLoc, outLoc]) {
      if (!loc) continue;
      counts.set(loc, (counts.get(loc) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
    .map(([name]) => name)
    .slice(0, Math.max(0, limit || 0));
}

export default function AttendanceScreen() {
  const {
    historyRecords,
    deletedRecords,
    openRecord,
    todayRecord,
    todayKey,
    busy,
    addTimeIn,
    addTimeOut,
    updateRecord,
    deleteRecord,
    purgeRecord,
    restoreRecord,
    setAutoTimeOut,
  } = useRecords();
  const { settings, busy: settingsBusy, updateReminder, enableReminders, disableReminders, updateAutoTimeOut, derived } = useSettings();

  const isBusy = busy || settingsBusy;
  const [editVisible, setEditVisible] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [recycleVisible, setRecycleVisible] = useState(false);

  const activeRecord = todayRecord || openRecord;

  const quickLocations = useMemo(() => {
    const base = [activeRecord, ...historyRecords].filter(Boolean);
    const top = getTopLocations(base, 3);
    const merged = [...top, ...DEFAULT_LOCATIONS].filter(Boolean);
    return [...new Set(merged)].slice(0, 3);
  }, [activeRecord, historyRecords]);

  const sortedDeleted = useMemo(() => {
    const list = Array.isArray(deletedRecords) ? deletedRecords : [];
    const copy = [...list];
    copy.sort((a, b) => String(b.deletedAt || '').localeCompare(String(a.deletedAt || '')));
    return copy;
  }, [deletedRecords]);

  const openEdit = (record) => {
    setEditRecord(record);
    setEditVisible(true);
  };

  const handleDelete = (record) => {
    // Commented on 2026-05-25: Alert button callbacks were unreliable in Web/PWA, so delete did not execute there.
    // Alert.alert('Confirm delete', `Move ${record?.date || ''} to Recycle Bin?`, [
    //   { text: 'Cancel', style: 'cancel' },
    //   { text: 'Delete', style: 'destructive', onPress: () => deleteRecord(record?.id) },
    // ]);
    return confirmAction({
      title: 'Confirm delete',
      message: `Move ${record?.date || ''} to Recycle Bin?`,
      confirmText: 'Confirm',
      destructive: true,
      onConfirm: () => deleteRecord(record?.id),
    });
  };

  const handlePurgeDeleted = (record) => {
    // Commented on 2026-05-25: Alert button callbacks were unreliable in Web/PWA, so purge did not execute there.
    // Alert.alert('Confirm purge', `Permanently delete ${record?.date || ''} from Recycle Bin? This cannot be undone.`, [
    //   { text: 'Cancel', style: 'cancel' },
    //   { text: 'Purge', style: 'destructive', onPress: () => purgeRecord(record?.id) },
    // ]);
    return confirmAction({
      title: 'Confirm purge',
      message: `Permanently delete ${record?.date || ''} from Recycle Bin? This cannot be undone.`,
      confirmText: 'Confirm',
      destructive: true,
      onConfirm: () => purgeRecord(record?.id),
    });
  };

  const handleRestore = async (record) => {
    const res = await restoreRecord(record?.id, { overwrite: false });
    if (res?.ok) return;
    if (res?.reason !== 'date_conflict') return showInfo('Tip', 'Restore failed. Please try again.');
    // Commented on 2026-05-25: Alert button callbacks were unreliable in Web/PWA for overwrite restore.
    // Alert.alert('Date conflict', 'A record already exists for this date. Overwrite?', [
    //   { text: 'Cancel', style: 'cancel' },
    //   {
    //     text: 'Overwrite',
    //     style: 'destructive',
    //     onPress: async () => {
    //       const r2 = await restoreRecord(record?.id, { overwrite: true });
    //       if (!r2?.ok) Alert.alert('Tip', 'Overwrite restore failed. Please try again.');
    //     },
    //   },
    // ]);
    return confirmAction({
      title: 'Date conflict',
      message: 'A record already exists for this date. Overwrite?',
      confirmText: 'Confirm',
      destructive: true,
      onConfirm: async () => {
        const r2 = await restoreRecord(record?.id, { overwrite: true });
        if (!r2?.ok) showInfo('Tip', 'Overwrite restore failed. Please try again.');
      },
    });
  };

  const header = (
    <AttendanceHeader
      todayKey={todayKey}
      activeRecord={activeRecord}
      quickLocations={quickLocations}
      deletedCount={sortedDeleted.length}
      isBusy={isBusy}
      settings={settings}
      derived={derived}
      addTimeIn={addTimeIn}
      addTimeOut={addTimeOut}
      updateReminder={updateReminder}
      enableReminders={enableReminders}
      disableReminders={disableReminders}
      updateAutoTimeOut={updateAutoTimeOut}
      setAutoTimeOut={setAutoTimeOut}
      onOpenEdit={openEdit}
      onDelete={handleDelete}
      onOpenRecycle={() => setRecycleVisible(true)}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <RecordList
        records={historyRecords}
        header={header}
        onEdit={openEdit}
        onDelete={handleDelete}
        disabled={isBusy}
      />

      <EditRecordModal
        visible={editVisible}
        record={editRecord}
        quickLocations={quickLocations}
        disabled={isBusy}
        onClose={() => setEditVisible(false)}
        onSave={async (id, patch) => {
          const res = await updateRecord(id, patch);
          if (res?.ok) {
            showInfo('Success', 'Record updated.');
            setEditVisible(false);
          } else {
            showInfo('Tip', 'Save failed. Please try again.');
          }
        }}
      />

      <RecycleBinModal
        visible={recycleVisible}
        records={sortedDeleted}
        disabled={isBusy}
        onClose={() => setRecycleVisible(false)}
        onRestore={handleRestore}
        onPurge={handlePurgeDeleted}
      />
      <DialogHost />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f7f7f7' },
});

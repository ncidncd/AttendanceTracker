import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

let openDialog = null;

function formatDialogText(title, message) {
  const t = title ? String(title) : '';
  const m = message ? String(message) : '';
  if (t && m) return `${t}\n\n${m}`;
  return t || m;
}

export function showInfo(title, message) {
  // Commented on 2026-05-25: browser alert labels cannot be customized in iPhone Safari/PWA.
  // if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
  //   window.alert(formatDialogText(title, message));
  //   return;
  // }
  // Alert.alert(title, message);
  return showDialog({ title, message, confirmText: 'Confirm', hideCancel: true });
}

export function confirmAction({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', destructive = false, onConfirm, onCancel }) {
  // Commented on 2026-05-25: browser confirm labels cannot be customized and showed iPhone Safari system text.
  // if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.confirm === 'function') {
  //   const ok = window.confirm(formatDialogText(title, message));
  //   return Promise.resolve(ok ? onConfirm?.() : onCancel?.());
  // }
  //
  // Alert.alert(title, message, [
  //   { text: cancelText, style: 'cancel', onPress: onCancel },
  //   { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  // ]);
  return showDialog({ title, message, confirmText, cancelText, destructive, onConfirm, onCancel });
}

function showDialog(config) {
  if (openDialog) {
    return new Promise((resolve) => openDialog({ ...config, resolve }));
  }

  Alert.alert(config.title, config.message);
  return Promise.resolve();
}

export function DialogHost() {
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    openDialog = setDialog;
    return () => {
      if (openDialog === setDialog) openDialog = null;
    };
  }, []);

  const close = async (confirmed) => {
    const current = dialog;
    if (!current) return;
    setDialog(null);
    try {
      if (confirmed) await current.onConfirm?.();
      else await current.onCancel?.();
    } finally {
      current.resolve?.(confirmed);
    }
  };

  return (
    <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={() => close(false)}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {dialog?.title ? <Text style={styles.title}>{dialog.title}</Text> : null}
          {dialog?.message ? <Text style={styles.message}>{dialog.message}</Text> : null}
          <View style={styles.actions}>
            {!dialog?.hideCancel ? (
              <Pressable style={[styles.button, styles.secondaryButton]} onPress={() => close(false)}>
                <Text style={styles.secondaryText}>{dialog?.cancelText || 'Cancel'}</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={[styles.button, styles.primaryButton, dialog?.destructive && styles.dangerButton]}
              onPress={() => close(true)}
            >
              <Text style={styles.primaryText}>{dialog?.confirmText || 'Confirm'}</Text>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 14,
    padding: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
  },
  title: {
    color: '#222',
    fontSize: 16,
    fontWeight: '900',
  },
  message: {
    marginTop: 10,
    color: '#444',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  button: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    backgroundColor: '#f1f1f1',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  dangerButton: {
    backgroundColor: '#ff3b30',
  },
  secondaryText: {
    color: '#333',
    fontWeight: '900',
  },
  primaryText: {
    color: '#fff',
    fontWeight: '900',
  },
});
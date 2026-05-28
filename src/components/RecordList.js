import { FlatList, StyleSheet, View } from 'react-native';
import RecordCard from './RecordCard';

export default function RecordList({ records, header, onEdit, onDelete, disabled }) {
  const data = Array.isArray(records) ? records : [];

  return (
    <FlatList
      data={data}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <View style={styles.item}>
          <RecordCard record={item} onEdit={onEdit} onDelete={onDelete} disabled={disabled} />
        </View>
      )}
      ListHeaderComponent={header || null}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      removeClippedSubviews
      windowSize={8}
      initialNumToRender={12}
      maxToRenderPerBatch={20}
      updateCellsBatchingPeriod={50}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 24,
  },
  item: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
});

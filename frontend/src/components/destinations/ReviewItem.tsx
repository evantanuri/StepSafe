import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, SPACING } from '../../theme/colors';
import { FONT } from '../../theme/typography';
import type { Review } from '../../types/integration';

export default function ReviewItem({ review }: { review: Review }) {
  return (
    <View style={styles.item} accessible accessibilityLabel={`${review.author}, rating ${review.rating} dari 5. ${review.comment}`}>
      <View style={styles.head}>
        <Text style={styles.author}>{review.author}</Text>
        {review.rating > 0 ? (
          <View style={styles.rating}>
            <Ionicons name="star" size={14} color={COLORS.primary} />
            <Text style={styles.score}>{review.rating}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.comment}>{review.comment}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.ink, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  author: { flex: 1, fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  score: { fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text },
  comment: { fontSize: 14, lineHeight: 20, fontFamily: FONT.regular, color: COLORS.text },
});

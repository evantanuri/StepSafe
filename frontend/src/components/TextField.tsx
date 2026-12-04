import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { COLORS, RADIUS } from '../theme/colors';
import type { IconName } from '../utils/labels';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  helper?: string;
  icon?: IconName;
  maxLengthHint?: number;
}

// Port TypeScript dari components/CustomInput.js KatalogKu.
export default function TextField({
  label,
  error,
  helper,
  icon,
  maxLengthHint,
  style,
  value,
  multiline,
  ...rest
}: TextFieldProps) {
  const length = typeof value === 'string' ? value.length : 0;
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, multiline && styles.fieldMultiline, error ? styles.fieldError : null]}>
        {icon ? <Ionicons name={icon} size={20} color={COLORS.muted} /> : null}
        <TextInput
          {...rest}
          value={value}
          multiline={multiline}
          accessibilityLabel={label}
          accessibilityHint={error ?? helper}
          placeholderTextColor={COLORS.muted}
          style={[styles.input, multiline && styles.inputMultiline, style]}
        />
      </View>
      <View style={styles.footer}>
        <Text style={error ? styles.error : styles.helper}>{error ?? helper ?? ''}</Text>
        {maxLengthHint ? (
          <Text style={[styles.helper, length > maxLengthHint && styles.error]}>
            {length}/{maxLengthHint}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 10 },
  label: { marginBottom: 6, color: COLORS.text, fontSize: 14, fontWeight: '600' },
  field: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
  },
  fieldMultiline: { alignItems: 'flex-start', paddingTop: 4 },
  fieldError: { borderColor: COLORS.danger, borderWidth: 1.5 },
  input: { flex: 1, minWidth: 0, paddingVertical: 10, color: COLORS.text, fontSize: 15 },
  inputMultiline: { minHeight: 96, textAlignVertical: 'top' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  helper: { color: COLORS.muted, fontSize: 13, flexShrink: 1 },
  error: { color: COLORS.danger, fontSize: 13, flexShrink: 1 },
});

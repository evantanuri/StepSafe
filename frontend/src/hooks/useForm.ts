import { useCallback, useState } from 'react';
import { hasErrors, type FieldErrors } from '../utils/validators';

// Port TypeScript dari hooks/useForm.js pada praktikum KatalogKu.
export function useForm<T extends object>(initialValues: T, validate: (values: T) => FieldErrors<T>) {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<T>>({});

  const setField = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }, []);

  /** Untuk TextInput: onChangeText={handleChange('email')}. */
  const handleChange = useCallback(
    (field: keyof T) => (text: string) => setField(field, text as T[keyof T]),
    [setField],
  );

  /** Menjalankan validasi; onValid hanya dipanggil jika tidak ada error. */
  const submit = useCallback(
    (onValid: (values: T) => void | Promise<void>) => () => {
      const nextErrors = validate(values);
      setErrors(nextErrors);
      if (!hasErrors(nextErrors)) return onValid(values);
      return undefined;
    },
    [validate, values],
  );

  const reset = useCallback(
    (nextValues: T = initialValues) => {
      setValues(nextValues);
      setErrors({});
    },
    [initialValues],
  );

  return { values, errors, setValues, setErrors, setField, handleChange, submit, reset };
}

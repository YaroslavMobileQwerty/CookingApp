import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip } from '~/shared/ui/components/Chip';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { AddOwnChipProps } from './types';

// «Додати своє»: a dashed chip that opens a field; Enter adds what was typed.
export const AddOwnChip = ({ label, placeholder, maxLength, onAdd }: AddOwnChipProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState('');

  const handleSubmit = () => {
    if (text.trim()) onAdd(text);
    setText('');
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <View style={styles.field}>
        <TextInputField
          value={text}
          onChangeText={setText}
          onSubmitEditing={handleSubmit}
          onBlur={() => setIsEditing(false)}
          placeholder={placeholder}
          maxLength={maxLength}
          returnKeyType="done"
          autoFocus
          testID="tastes-add-own-input"
        />
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => setIsEditing(true)}
      style={styles.chip}
      testID="tastes-add-own"
    >
      <Chip variant="dashed" label={label} />
    </Pressable>
  );
};

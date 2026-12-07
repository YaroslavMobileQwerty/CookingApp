import { useCallback, useState } from 'react';

// Press state for kit pressables, so the pressed look is a style variant rather than a style
// function.
export const usePressed = () => {
  const [isPressed, setIsPressed] = useState(false);
  const onPressIn = useCallback(() => setIsPressed(true), []);
  const onPressOut = useCallback(() => setIsPressed(false), []);

  return { isPressed, onPressIn, onPressOut };
};

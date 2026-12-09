import { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';

interface StrobePreviewProps {
  duration?: number;
}

const StrobePreview = ({ duration = 300 }: StrobePreviewProps) => {
  const [isWhite, setIsWhite] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsWhite((prev) => !prev);
    }, duration);

    return () => clearInterval(interval);
  }, [duration]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isWhite ? 'white' : 'black',
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
  },
});

export default StrobePreview;

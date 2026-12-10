import { useEffect, useState } from 'react';
import { View, Animated, StyleSheet } from 'react-native';

interface PulsePreviewProps {
  color?: string;
  duration?: number;
}

const PulsePreview = ({ color = 'red', duration = 1000 }: PulsePreviewProps) => {
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [opacity, duration]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.pulse,
          {
            backgroundColor: color,
            opacity,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    backgroundColor: 'black',
  },
  pulse: {
    width: '100%',
    height: '100%',
  },
});

export default PulsePreview;

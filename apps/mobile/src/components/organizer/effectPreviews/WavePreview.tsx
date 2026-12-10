import { useEffect, useState } from 'react';
import { View, Animated, StyleSheet } from 'react-native';

interface WavePreviewProps {
  durationPerColor?: number;
}

const WavePreview = ({ durationPerColor = 2000 }: WavePreviewProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [nextIndex, setNextIndex] = useState(1);
  const [fadeAnim] = useState(() => new Animated.Value(0));

  const colors = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];

  useEffect(() => {
    const animate = () => {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: durationPerColor,
        useNativeDriver: true,
      }).start(() => {
        // After animation completes, update indices and reset
        setCurrentIndex((prev) => (prev + 1) % colors.length);
        setNextIndex((prev) => (prev + 1) % colors.length);
        fadeAnim.setValue(0);
      });
    };

    animate();
  }, [fadeAnim, durationPerColor, currentIndex, colors.length]);

  return (
    <View style={styles.container}>
      {/* Current color layer */}
      <View
        style={[
          styles.wave,
          {
            backgroundColor: colors[currentIndex],
          },
        ]}
      />
      {/* Next color layer with fade in */}
      <Animated.View
        style={[
          styles.wave,
          {
            backgroundColor: colors[nextIndex],
            opacity: fadeAnim,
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
  wave: {
    width: '100%',
    height: '100%',
  },
});

export default WavePreview;

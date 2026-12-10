import { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';

interface RainbowPreviewProps {
  durationPerColor?: number;
}

const RainbowPreview = ({ durationPerColor = 200 }: RainbowPreviewProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Neon rainbow colors
  const rainbowColors = [
    '#FF0080', // Neon Pink
    '#FF0000', // Neon Red
    '#FF8000', // Neon Orange
    '#FFFF00', // Neon Yellow
    '#00FF00', // Neon Green
    '#00FFFF', // Neon Cyan
    '#0080FF', // Neon Blue
    '#8000FF', // Neon Purple
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % rainbowColors.length);
    }, durationPerColor);

    return () => clearInterval(interval);
  }, [durationPerColor, rainbowColors.length]);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: rainbowColors[currentIndex],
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

export default RainbowPreview;

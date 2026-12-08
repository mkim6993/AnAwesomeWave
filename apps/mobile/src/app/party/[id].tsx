import { useLocalSearchParams, router } from 'expo-router';
import { StyleSheet, View, Pressable, useWindowDimensions } from 'react-native';
import { useState, useEffect } from 'react';
import { Feather, FontAwesome6 } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Query
import { useAuth } from '@/providers/AuthProvider';
import { useParty } from '@/api/queries/party';
import { usePartyWebSocket } from '@/hooks/useWebSocket';

// Components
import TitleText from '@/components/ui/TitleText';
import ComButton from '@/components/ui/ComButton';
import OverlayContainer from '@/components/ui/OverlayContainer';
import ShareSection from '@/components/ui/ShareSection';
import Marquee from '@/components/ui/Marquee';

import LoadingIsland from '@/components/ui/LoadingIsland';

const partyWSURL = process.env.EXPO_PUBLIC_WS_URL;

export default function PartyScreen() {
  const { userId } = useAuth();
  const { id, isPreview } = useLocalSearchParams<{ id: string; isPreview?: string }>();
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const { data, isLoading } = useParty(id);
  const { connect, disconnect, lastLightEvent } = usePartyWebSocket(partyWSURL, id, userId);

  const [isPlaying, setIsPlaying] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  // Derive backdrop color from isPlaying and lastLightEvent instead of using effect
  const backdrop = (() => {
    console.log('backdrop')
    if (!isPlaying) return 'gray';

    if (lastLightEvent) {
      if (lastLightEvent.group === 'solid') {
        return lastLightEvent.name;
      } else if (lastLightEvent.group === 'group' && lastLightEvent.name === 'twinkle') {
        return 'black';
      } else if (lastLightEvent.group === 'individual' && lastLightEvent.name === 'rainbow') {
        // @TODO
        return 'gray';
      } else if (lastLightEvent.group === 'operator' && lastLightEvent.name === 'clear') {
        return 'gray';
      }
    }
    return 'gray';
  })();

  const goToBoard = () => {
    router.replace('/');
  };

  const returnToCreate = () => {
    router.canGoBack() && !isPreview ? router.back() : router.replace('/create');
  };

  const handleSettings = () => {
    if (!isLocked) {
      setShowSettings(true);
    }
  };

  const togglePlayPause = () => {
    if (!isLocked) {
      setIsPlaying(!isPlaying);
    }
  };

  const handleShare = () => {
    // TODO: Implement share functionality
    alert('Share Party');
  };

  const handleLeaveParty = () => {
    setShowSettings(false);
    goToBoard();
  };

  const dismissSettings = () => {
    setShowSettings(false);
  };

  const handleLockPress = () => {
    setIsLocked(!isLocked);
  };

  useEffect(() => {
    if (isPreview === 'true') return;
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  if (isLoading)
    return (
      <View style={styles.container}>
        <LoadingIsland />
      </View>
    );

  return (
    <View style={styles.container}>
      <View
        style={{
          backgroundColor: backdrop,
          flex: 1,
          width: '100%',
          justifyContent: 'center',
          alignItems: 'center',
          paddingTop: insets.top,
        }}
      >
        {isPreview && (
          <View
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
            }}
          >
            <ComButton
              text="RETURN"
              textSizeVariant="h3"
              textColor="black"
              onPress={returnToCreate}
            />
          </View>
        )}
        {/* Top Center Lock Button */}
        <View
          style={[
            styles.lockButton,
            {
              top: insets.top + 10,
              opacity: isLocked ? .5 : 1
            }
          ]}
        >
          <Pressable
            onLongPress={handleLockPress}
            delayLongPress={500}
            style={styles.lockButtonInner}
          >
            <FontAwesome6
              name={isLocked ? 'lock' : 'lock-open'}
              size={24}
              color={'white'}
            />
            <TitleText variant="h3" color={'white'}>
              {isLocked ? 'hold to unlock' : 'hold to lock'}
            </TitleText>
          </Pressable>
        </View>

        {/* Center Play/Pause Button */}
        <Pressable
          style={[
            styles.playPauseButton,
            {
              opacity: isPlaying ? 0.4 : 1,
            },
          ]}
          onPress={togglePlayPause}
          disabled={isLocked}
        >
          <FontAwesome6
            name={isPlaying ? 'pause' : 'play'}
            size={55}
            color={isLocked ? '#666' : 'white'}
          />
        </Pressable>
        {!isPlaying && (
          <TitleText
            variant="h3"
            color='black'
          >
            press Play to join the party
          </TitleText>
        )}
        {/* <View>
          <Button
            title='help'
            onPress={printHelp}
          />
        </View> */}
      </View>

      {/* Bottom Overlay */}
      <View
        style={[
          styles.bottomOverlay,
          {
            backgroundColor: isPlaying ? 'rgba(0, 0, 0, 0.1)' : 'rgba(0, 0, 0, 0.55)',
          },
        ]}
      >
        {/* <TitleText variant='h1' numberOfLines={1}>
          {data?.party?.name}
        </TitleText> */}
        <Marquee
          texts={[data?.party?.name || 'Party', `SHARE CODE: ${data?.party?.joinCode || '---'}`]}
          fontSize={32}
          color={isPlaying ? 'rgba(0, 0, 0, 0.4)' : 'white'}
          direction="left"
          containerDimensions={{ width: screenWidth * 0.8, height: 50 }}
          flowSpeed={100}
          durationBetweenUnit={0}
        />

        {/* Settings Button in Bottom Right */}
        <Pressable
          style={[
            styles.bottomGearButton,
            {
              width: screenWidth * 0.2,
            },
          ]}
          onPress={handleSettings}
          disabled={isLocked}
        >
          <Feather name="settings" size={28} color={isLocked ? '#666' : 'white'} />
        </Pressable>
      </View>

      {/* Settings Overlay */}
      <OverlayContainer visible={showSettings}>
        {/* Gear Icon */}
        <View style={styles.settingsSection}>
          <Feather name="settings" size={48} color="white" />
        </View>

        {/* QR Icon with Copy and Share Buttons */}
        <ShareSection joinCode={data?.party?.joinCode || 'err'} onShare={handleShare} />

        {/* Buttons */}
        <View style={styles.settingsSection}>
          <ComButton
            text="LEAVE PARTY"
            textColor="white"
            textSizeVariant="h2"
            backgroundColor="black"
            onPress={handleLeaveParty}
          />
          <ComButton
            text="RETURN HOME"
            textColor="white"
            textSizeVariant="h2"
            backgroundColor="black"
            onPress={handleLeaveParty}
          />
          <ComButton
            text="dismiss"
            textColor="white"
            textSizeVariant="h3"
            hasContainer={false}
            onPress={dismissSettings}
          />
        </View>
      </OverlayContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockButton: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 8,
    zIndex: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  lockButtonActive: {
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  lockButtonInner: {
    alignItems: 'center',
  },
  playPauseButton: {
    padding: 20,
  },
  bottomOverlay: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    position: 'absolute',
    bottom: 0,
  },
  bottomGearButton: {
    padding: 10,
  },
  settingsSection: {
    marginVertical: 20,
    alignItems: 'center',
    width: '100%',
  },
});

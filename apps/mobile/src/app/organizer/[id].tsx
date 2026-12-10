import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import { StyleSheet, View, Image, useWindowDimensions } from 'react-native';
import { useState, useCallback } from 'react';

// auth
import { useAuth } from '@/providers/AuthProvider';

// components
import TitleText from '@/components/ui/TitleText';
import ComButton from '@/components/ui/ComButton';
import LoadingIsland from '@/components/ui/LoadingIsland';
import SafeScreen from '@/components/ui/SafeScreen';

import OverlayContainer from '@/components/ui/OverlayContainer';
import ShareSection from '@/components/ui/ShareSection';

// api
import { useParty, useEndParty } from '@/api/queries';

export default function PartyOrganizerViewScreen() {
  const { userId } = useAuth();
  const { id } = useLocalSearchParams<{ id: string; partyName?: string }>();
  const { width: screenWidth } = useWindowDimensions();

  const [showShare, setShowShare] = useState<boolean>(false);

  // Fetch user parties with React Query
  const { data, refetch } = useParty(id);

  // End party mutation
  const endPartyMutation = useEndParty();

  const goToController = () => {
    router.push({
      pathname: `/organizer/[id]/lightController`,
      params: {
        id,
        partyName: partyData?.name || 'Party',
      },
    });
  };

  const handleShare = () => {
    // TODO: Implement share functionality
    alert('Share Party');
  };

  const handleEndParty = () => {
    if (!userId) {
      return;
    }

    endPartyMutation.mutate(
      { partyId: id, userId: userId },
      {
        onSuccess: () => {
          // Navigate back to home after successfully ending the party
          router.replace('/');
        },
        onError: (error) => {
          // Show error message to user
          alert(`Failed to end party: ${error.message}`);
        },
      }
    );
  };

  const goToBoard = () => {
    router.replace('/');
  };

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const partyData = data?.party;

  return (
    <SafeScreen edges={['top', 'bottom']}>
      <View style={styles.container}>
        {/* Party Name */}
        <View style={styles.formContainer}>
          <TitleText variant="h3">Party Name:</TitleText>
          <TitleText variant="h1">{partyData?.name}</TitleText>
        </View>

        {/* Image */}
        <TitleText variant="h3">Poster:</TitleText>
        <Image
          source={require('@/assets/images/currents.png')}
          resizeMode={'cover'}
          style={{
            width: screenWidth * 0.55,
            height: screenWidth * 0.8,
          }}
        />

        {/* Buttons */}
        <View style={styles.formContainer}>
          <ComButton
            text="OPERATE LIGHTS"
            textColor="black"
            textSizeVariant="h2"
            backgroundColor="#84FF32"
            onPress={goToController}
          />
          <ComButton
            text="SHARE INVITE"
            textColor="black"
            textSizeVariant="h2"
            backgroundColor="#FF87DF"
            onPress={() => setShowShare(true)}
          />
          <ComButton
            text="END PARTY"
            textColor="white"
            textSizeVariant="h2"
            backgroundColor="black"
            onPress={handleEndParty}
          />
          <ComButton
            text="go home"
            textColor="black"
            textSizeVariant="h3"
            hasContainer={false}
            onPress={goToBoard}
          />
        </View>

        {/* Share Overlay */}
        <OverlayContainer
          visible={showShare}
          containerStyle={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
        >
          <ShareSection joinCode={partyData?.joinCode || ''} onShare={handleShare} />
          <ComButton
            text="dismiss"
            textColor="white"
            textSizeVariant="h3"
            hasContainer={false}
            onPress={() => setShowShare(false)}
          />
        </OverlayContainer>

        {/* Loading Island for End Party */}
        <LoadingIsland visible={endPartyMutation.isPending} />
      </View>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 10,
  },
  formContainer: {
    marginVertical: 10,
  },
});

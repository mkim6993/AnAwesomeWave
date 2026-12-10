import { QueryProvider } from '@/providers/QueryProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { TimelineProvider } from '@/providers/TimelineProvider';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <QueryProvider>
          <TimelineProvider>
            <Stack
              screenOptions={{
                headerShown: false,
              }}
            >
              {/* Tab group - the main app experience */}
              <Stack.Screen name="(home)" options={{ headerShown: false }} />

              {/* Modal-style screens that overlay tabs */}
              <Stack.Screen
                name="party/[id]"
                options={{
                  presentation: 'card', // or 'modal' for slide-up effect
                  title: 'Party',
                }}
              />

              <Stack.Screen
                name="invite/[id]"
                options={{
                  presentation: 'card',
                  title: 'Invite',
                }}
              />

              <Stack.Screen
                name="organizer/[id]"
                options={{
                  presentation: 'card',
                  title: 'Organizer',
                }}
              />
            </Stack>
          </TimelineProvider>
        </QueryProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

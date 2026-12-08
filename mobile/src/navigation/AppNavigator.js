import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useFocusLock } from '../context/FocusLockContext';
import { AuthScreen } from '../screens/AuthScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { PlannerScreen } from '../screens/PlannerScreen';
import { FocusTimerScreen } from '../screens/FocusTimerScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SubjectsScreen } from '../screens/SubjectsScreen';
import { AssignmentsScreen } from '../screens/AssignmentsScreen';
import { ExamTrackerScreen } from '../screens/ExamTrackerScreen';
import { NotesScreen } from '../screens/NotesScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const TAB_ICONS = {
  Home: ['home', 'home-outline'],
  Planner: ['calendar', 'calendar-outline'],
  Timer: ['timer', 'timer-outline'],
  Progress: ['bar-chart', 'bar-chart-outline'],
  Profile: ['person', 'person-outline'],
};

function MainTabs() {
  const { colors } = useTheme();
  const { isFocusLocked } = useFocusLock();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarStyle: isFocusLocked
          ? { display: 'none' }
          : {
              borderTopColor: colors.border,
              backgroundColor: colors.card,
              height: 60,
              paddingBottom: 6,
              paddingTop: 6,
            },
        tabBarIcon: ({ focused, color, size }) => {
          const pair = TAB_ICONS[route.name] || ['ellipse', 'ellipse-outline'];
          return <Ionicons name={focused ? pair[0] : pair[1]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} />
      <Tab.Screen name="Planner" component={PlannerScreen} />
      <Tab.Screen name="Timer" component={FocusTimerScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { user, loading } = useAuth();
  const { colors } = useTheme();
  const { isFocusLocked } = useFocusLock();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: colors.bg,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, gestureEnabled: !isFocusLocked }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="Subjects" component={SubjectsScreen} />
        <Stack.Screen name="Assignments" component={AssignmentsScreen} />
        <Stack.Screen name="ExamTracker" component={ExamTrackerScreen} />
        <Stack.Screen name="Notes" component={NotesScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

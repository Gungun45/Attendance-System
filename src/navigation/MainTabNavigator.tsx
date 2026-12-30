import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  CalendarCheck2,
  Home,
  ScanFace,
  UserCircle,
} from 'lucide-react-native';
import { colors, typography } from '../constants';
import { HomeDashboardScreen } from '../screens';
import type { MainTabParamList } from '../types';
import { AttendanceNavigator } from './AttendanceNavigator';
import { FaceAnalyzerNavigator } from './FaceAnalyzerNavigator';
import { ProfileNavigator } from './ProfileNavigator';

const Tab = createBottomTabNavigator<MainTabParamList>();

function HomeIcon({ color, size }: { color: string; size: number }) {
  return <Home size={size} color={color} />;
}

function FaceIcon({ color, size }: { color: string; size: number }) {
  return <ScanFace size={size} color={color} />;
}

function AttendanceIcon({ color, size }: { color: string; size: number }) {
  return <CalendarCheck2 size={size} color={color} />;
}

function ProfileIcon({ color, size }: { color: string; size: number }) {
  return <UserCircle size={size} color={color} />;
}

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          ...typography.small,
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeDashboardScreen}
        options={{
          title: 'Home',
          tabBarIcon: HomeIcon,
        }}
      />
      <Tab.Screen
        name="FaceAnalyzerTab"
        component={FaceAnalyzerNavigator}
        options={{
          title: 'Face Analyzer',
          tabBarIcon: FaceIcon,
        }}
      />
      <Tab.Screen
        name="AttendanceTab"
        component={AttendanceNavigator}
        options={{
          title: 'Attendance',
          tabBarIcon: AttendanceIcon,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileNavigator}
        options={{
          title: 'Profile',
          tabBarIcon: ProfileIcon,
        }}
      />
    </Tab.Navigator>
  );
}

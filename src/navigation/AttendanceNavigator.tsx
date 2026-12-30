import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  AttendanceHistoryScreen,
  AttendanceHomeScreen,
  AttendanceSuccessScreen,
  FaceVerificationScreen,
  LocationVerificationScreen,
  MonthlyCalendarScreen,
} from '../screens';
import type { AttendanceStackParamList } from '../types';

const Stack = createNativeStackNavigator<AttendanceStackParamList>();

export function AttendanceNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="AttendanceHome"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="AttendanceHome" component={AttendanceHomeScreen} />
      <Stack.Screen
        name="LocationVerification"
        component={LocationVerificationScreen}
      />
      <Stack.Screen
        name="FaceVerification"
        component={FaceVerificationScreen}
      />
      <Stack.Screen
        name="AttendanceSuccess"
        component={AttendanceSuccessScreen}
      />
      <Stack.Screen
        name="AttendanceHistory"
        component={AttendanceHistoryScreen}
      />
      <Stack.Screen name="MonthlyCalendar" component={MonthlyCalendarScreen} />
    </Stack.Navigator>
  );
}

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  AnalysisDetailsScreen,
  AnalysisHistoryScreen,
  AnalysisResultScreen,
  FaceAnalyzerHomeScreen,
  FaceRegistrationScreen,
  FaceScanningScreen,
} from '../screens';
import type { FaceAnalyzerStackParamList } from '../types';

const Stack = createNativeStackNavigator<FaceAnalyzerStackParamList>();

export function FaceAnalyzerNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="FaceAnalyzerHome"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen
        name="FaceAnalyzerHome"
        component={FaceAnalyzerHomeScreen}
      />
      <Stack.Screen
        name="FaceRegistration"
        component={FaceRegistrationScreen}
      />
      <Stack.Screen name="FaceScanning" component={FaceScanningScreen} />
      <Stack.Screen name="AnalysisResult" component={AnalysisResultScreen} />
      <Stack.Screen name="AnalysisHistory" component={AnalysisHistoryScreen} />
      <Stack.Screen name="AnalysisDetails" component={AnalysisDetailsScreen} />
    </Stack.Navigator>
  );
}

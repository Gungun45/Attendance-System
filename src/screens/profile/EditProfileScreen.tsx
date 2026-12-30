import React, { useMemo, useState } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Building2, GraduationCap, Phone, User } from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppSelect,
  ErrorMessage,
  ScreenContainer,
} from '../../components';
import {
  COURSES_BY_DEPARTMENT,
  DEPARTMENTS,
  colors,
  spacing,
} from '../../constants';
import { useAuth } from '../../hooks';
import type { ProfileStackParamList } from '../../types';
import { validateFullName, validatePhoneNumber } from '../../utils';

type Props = NativeStackScreenProps<ProfileStackParamList, 'EditProfile'>;

export function EditProfileScreen({ navigation }: Props) {
  const { student, updateProfile } = useAuth();

  const [fullName, setFullName] = useState(student?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(student?.phoneNumber ?? '');
  const [department, setDepartment] = useState(student?.department ?? '');
  const [course, setCourse] = useState(student?.course ?? '');
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const courseOptions = useMemo(
    () => (department ? COURSES_BY_DEPARTMENT[department] ?? [] : []),
    [department],
  );

  if (!student) {
    return null;
  }

  const handleSave = async () => {
    setSavedMessage(null);
    setErrorMessage(null);

    const nameErr = validateFullName(fullName);
    const phoneErr = validatePhoneNumber(phoneNumber);
    if (nameErr || phoneErr || !department || !course) {
      setErrorMessage(
        nameErr || phoneErr || 'Please select both department and course.',
      );
      return;
    }

    const result = await updateProfile({
      studentId: student.studentId,
      fullName,
      phoneNumber,
      department,
      course,
    });

    if (result.meta.requestStatus === 'fulfilled') {
      setSavedMessage('Profile updated and persisted locally.');
    } else {
      setErrorMessage('Could not save profile changes.');
    }
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Edit Profile"
          subtitle={student.studentId}
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {errorMessage ? (
        <ErrorMessage
          tone="error"
          message={errorMessage}
          onDismiss={() => setErrorMessage(null)}
        />
      ) : null}

      {savedMessage ? (
        <ErrorMessage
          tone="success"
          message={savedMessage}
          onDismiss={() => setSavedMessage(null)}
        />
      ) : null}

      <AppCard style={styles.card}>
        <AppInput
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          leftIcon={<User size={18} color={colors.primary} />}
          required
        />

        <AppInput
          label="Phone Number"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          leftIcon={<Phone size={18} color={colors.primary} />}
          required
        />

        <AppSelect
          label="Department"
          placeholder="Select department"
          value={department}
          options={DEPARTMENTS}
          onSelect={nextDept => {
            setDepartment(nextDept);
            const allowed = COURSES_BY_DEPARTMENT[nextDept] ?? [];
            if (!allowed.some(opt => opt.value === course)) {
              setCourse('');
            }
          }}
          leftIcon={<Building2 size={18} color={colors.primary} />}
          required
        />

        <AppSelect
          label="Course"
          placeholder="Select course"
          value={course}
          options={courseOptions}
          onSelect={setCourse}
          disabled={!department}
          leftIcon={<GraduationCap size={18} color={colors.primary} />}
          required
        />
      </AppCard>

      <AppButton label="Save Changes" onPress={handleSave} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
});

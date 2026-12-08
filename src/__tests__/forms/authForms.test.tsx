import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import LoginScreen from '@/app/(auth)/login';
import RegisterScreen from '@/app/(auth)/register';
import { useAuthStore } from '@/store/authStore';

describe('Authentication Forms & Validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      infoMessage: null,
    });
  });

  describe('LoginScreen', () => {
    it('shows validation errors and blocks submit for invalid email and short password', async () => {
      const loginSpy = jest.fn(async () => true);
      useAuthStore.setState({ login: loginSpy });

      await render(<LoginScreen />);

      await fireEvent.changeText(screen.getByTestId('login-email-input'), 'not-an-email');
      await fireEvent.changeText(screen.getByTestId('login-password-input'), '123');
      await fireEvent.press(screen.getByText('Sign In'));

      expect(await screen.findByText('Please enter a valid email address')).toBeTruthy();
      expect(await screen.findByText('Password must be at least 6 characters')).toBeTruthy();
      expect(loginSpy).not.toHaveBeenCalled();
    });

    it('submits valid credentials and navigates to /(tabs)', async () => {
      const loginSpy = jest.fn(async () => true);
      useAuthStore.setState({ login: loginSpy });

      await render(<LoginScreen />);

      await fireEvent.changeText(screen.getByTestId('login-email-input'), 'athlete@pulsefit.app');
      await fireEvent.changeText(screen.getByTestId('login-password-input'), 'strongPass99');
      await fireEvent.press(screen.getByText('Sign In'));

      await waitFor(() => {
        expect(loginSpy).toHaveBeenCalledWith('athlete@pulsefit.app', 'strongPass99');
        expect(router.replace).toHaveBeenCalledWith('/(tabs)');
      });
    });

    it('renders inline error banner when login fails with server error', async () => {
      const loginSpy = jest.fn(async () => {
        useAuthStore.setState({ error: 'Invalid login credentials' });
        return false;
      });
      useAuthStore.setState({ login: loginSpy });

      await render(<LoginScreen />);

      await fireEvent.changeText(screen.getByTestId('login-email-input'), 'wrong@pulsefit.app');
      await fireEvent.changeText(screen.getByTestId('login-password-input'), 'wrongpass');
      await fireEvent.press(screen.getByText('Sign In'));

      const banner = await screen.findByTestId('login-error-banner');
      expect(banner).toBeTruthy();
      expect(screen.getByText('Invalid login credentials')).toBeTruthy();
      expect(router.replace).not.toHaveBeenCalled();
    });

    it('navigates to register and forgot-password screens', async () => {
      await render(<LoginScreen />);

      await fireEvent.press(screen.getByText('Sign Up'));
      expect(router.push).toHaveBeenCalledWith('/(auth)/register');

      await fireEvent.press(screen.getByText('Forgot password?'));
      expect(router.push).toHaveBeenCalledWith('/(auth)/forgot-password');
    });
  });

  describe('RegisterScreen', () => {
    it('rejects mismatched passwords and short name', async () => {
      const registerSpy = jest.fn(async () => true);
      useAuthStore.setState({ register: registerSpy });

      await render(<RegisterScreen />);

      await fireEvent.changeText(screen.getByTestId('register-name-input'), 'A');
      await fireEvent.changeText(screen.getByTestId('register-email-input'), 'new@pulsefit.app');
      await fireEvent.changeText(screen.getByTestId('register-password-input'), 'secret123');
      await fireEvent.changeText(screen.getByTestId('register-confirm-input'), 'different123');
      await fireEvent.press(screen.getByText('Create Account & Continue'));

      expect(await screen.findByText('Name must be at least 2 characters')).toBeTruthy();
      expect(await screen.findByText("Passwords don't match")).toBeTruthy();
      expect(registerSpy).not.toHaveBeenCalled();
    });

    it('submits valid registration and routes to /onboarding', async () => {
      const registerSpy = jest.fn(async () => true);
      useAuthStore.setState({ register: registerSpy });

      await render(<RegisterScreen />);

      await fireEvent.changeText(screen.getByTestId('register-name-input'), 'Jordan Hayes');
      await fireEvent.changeText(screen.getByTestId('register-email-input'), 'jordan@pulsefit.app');
      await fireEvent.changeText(screen.getByTestId('register-password-input'), 'secret123');
      await fireEvent.changeText(screen.getByTestId('register-confirm-input'), 'secret123');
      await fireEvent.press(screen.getByText('Create Account & Continue'));

      await waitFor(() => {
        expect(registerSpy).toHaveBeenCalledWith(
          'Jordan Hayes',
          'jordan@pulsefit.app',
          'secret123'
        );
        expect(router.replace).toHaveBeenCalledWith('/onboarding');
      });
    });
  });
});

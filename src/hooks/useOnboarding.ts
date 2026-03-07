import { useState, useEffect } from 'react';

export interface OnboardingState {
  completed: boolean;
  currentStep: number;
  dismissed: boolean;
}

const ONBOARDING_STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to FIE',
    description: 'Your offline-first financial analysis tool',
  },
  {
    id: 'upload',
    title: 'Upload Your Data',
    description: 'Go to Data Doctor to upload CSV files',
  },
  {
    id: 'dashboard',
    title: 'View Dashboard',
    description: 'See portfolio health at a glance',
  },
  {
    id: 'analysis',
    title: 'Deep Analysis',
    description: 'Explore metrics, risks, and scenarios',
  },
  {
    id: 'export',
    title: 'Export Reports',
    description: 'Download PDF and CSV reports',
  },
];

export function useOnboarding() {
  const [state, setState] = useState<OnboardingState>(() => {
    const stored = localStorage.getItem('fie_onboarding');
    if (stored) {
      return JSON.parse(stored);
    }
    return { completed: false, currentStep: 0, dismissed: false };
  });

  useEffect(() => {
    localStorage.setItem('fie_onboarding', JSON.stringify(state));
  }, [state]);

  const start = () => {
    setState({ completed: false, currentStep: 0, dismissed: false });
  };

  const next = () => {
    if (state.currentStep < ONBOARDING_STEPS.length - 1) {
      setState((s) => ({ ...s, currentStep: s.currentStep + 1 }));
    } else {
      setState((s) => ({ ...s, completed: true }));
    }
  };

  const skip = () => {
    setState((s) => ({ ...s, completed: true, dismissed: true }));
  };

  const goToStep = (step: number) => {
    setState((s) => ({ ...s, currentStep: step }));
  };

  const reset = () => {
    setState({ completed: false, currentStep: 0, dismissed: false });
    localStorage.removeItem('fie_onboarding');
  };

  return {
    state,
    steps: ONBOARDING_STEPS,
    start,
    next,
    skip,
    goToStep,
    reset,
    isComplete: state.completed,
    isDismissed: state.dismissed,
  };
}

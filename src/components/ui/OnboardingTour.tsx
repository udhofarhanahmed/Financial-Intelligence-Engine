import React from 'react';
import { ChevronRight, ChevronLeft, Check, X } from 'lucide-react';
import { OnboardingState } from '../../hooks/useOnboarding';

interface OnboardingTourProps {
  step: number;
  totalSteps: number;
  title: string;
  description: string;
  onNext: () => void;
  onSkip: () => void;
  targetElement?: string;
}

export function OnboardingTour({
  step,
  totalSteps,
  title,
  description,
  onNext,
  onSkip,
  targetElement,
}: OnboardingTourProps) {
  const progress = ((step + 1) / totalSteps) * 100;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 pointer-events-auto" />

      {/* Tour Card */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md pointer-events-auto">
        <div className="bg-slate-800 border border-slate-600 rounded-2xl shadow-2xl overflow-hidden">
          {/* Progress Bar */}
          <div className="h-1 bg-slate-700">
            <div
              className="h-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-100">{title}</h3>
                <p className="text-sm text-slate-400 mt-1">{description}</p>
              </div>
              <button
                onClick={onSkip}
                className="text-slate-500 hover:text-slate-300 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Step {step + 1} of {totalSteps}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={onSkip}
                  className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200 transition-colors"
                >
                  Skip Tour
                </button>
                <button
                  onClick={onNext}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg transition-all flex items-center gap-2"
                >
                  {step === totalSteps - 1 ? (
                    <>
                      <Check size={16} />
                      Get Started
                    </>
                  ) : (
                    <>
                      Next
                      <ChevronRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Highlight Target */}
      {targetElement && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            maskImage: `radial-gradient(circle 200px at 50% 50%, transparent 100%, black 100%)`,
          }}
        />
      )}
    </div>
  );
}

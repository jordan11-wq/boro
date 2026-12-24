'use client';

import type { VehicleType } from '@boro/core';
import type { DriverRecord } from '@boro/core/data';
import { create } from 'zustand';

export interface DriverOnboardingDraft {
  fullName: string;
  phone: string;
  commune: string;
  vehicleType: VehicleType;
  vehicleBrand: string;
  plate: string;
  momoOperator: DriverRecord['momoOperator'];
  momoNumber: string;
  emergencyName: string;
  emergencyPhone: string;
  capturedDocs: Record<string, boolean>;
}

interface DriverStoreState {
  activeDriverId: string;
  onboarding: DriverOnboardingDraft;
  setActiveDriverId: (driverId: string) => void;
  updateOnboarding: (patch: Partial<DriverOnboardingDraft>) => void;
  toggleDocument: (docKey: string) => void;
  resetOnboarding: () => void;
}

const INITIAL_ONBOARDING: DriverOnboardingDraft = {
  fullName: '',
  phone: '',
  commune: 'Marcory',
  vehicleType: 'moto',
  vehicleBrand: '',
  plate: '',
  momoOperator: 'Wave',
  momoNumber: '',
  emergencyName: '',
  emergencyPhone: '',
  capturedDocs: {
    selfie: false,
    cniRecto: false,
    cniVerso: false,
    permisRecto: false,
    permisVerso: false,
    vehicule: false,
    carteGrise: false,
    assurance: false,
  },
};

export const useDriverStore = create<DriverStoreState>((set) => ({
  activeDriverId: '',
  onboarding: { ...INITIAL_ONBOARDING, capturedDocs: { ...INITIAL_ONBOARDING.capturedDocs } },

  setActiveDriverId: (activeDriverId) => set({ activeDriverId }),

  updateOnboarding: (patch) =>
    set((state) => ({
      onboarding: {
        ...state.onboarding,
        ...patch,
      },
    })),

  toggleDocument: (docKey) =>
    set((state) => ({
      onboarding: {
        ...state.onboarding,
        capturedDocs: {
          ...state.onboarding.capturedDocs,
          [docKey]: !state.onboarding.capturedDocs[docKey],
        },
      },
    })),

  resetOnboarding: () =>
    set({
      onboarding: {
        ...INITIAL_ONBOARDING,
        capturedDocs: { ...INITIAL_ONBOARDING.capturedDocs },
      },
    }),
}));

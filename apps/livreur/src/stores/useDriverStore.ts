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
}

const INITIAL_ONBOARDING: DriverOnboardingDraft = {
  fullName: 'Kouassi Konan',
  phone: '07 79 34 12 08',
  commune: 'Marcory',
  vehicleType: 'moto',
  vehicleBrand: 'Yamaha Crux',
  plate: '4821 CI 01',
  momoOperator: 'Wave',
  momoNumber: '07 79 34 12 08',
  emergencyName: 'Konan Ahou (Sœur)',
  emergencyPhone: '05 11 22 33 44',
  capturedDocs: {
    selfie: false,
    cniRecto: true,
    cniVerso: false,
    permisRecto: false,
    permisVerso: false,
    vehicule: false,
    carteGrise: false,
    assurance: false,
  },
};

export const useDriverStore = create<DriverStoreState>((set) => ({
  activeDriverId: 'DRV-001',
  onboarding: { ...INITIAL_ONBOARDING },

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
}));

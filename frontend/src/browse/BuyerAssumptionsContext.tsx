import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  DEFAULT_BUYER_ASSUMPTIONS,
  type BuyerAssumptions,
} from './buyerAssumptions';

interface BuyerAssumptionsContextValue {
  assumptions: BuyerAssumptions;
  setAssumption: <K extends keyof BuyerAssumptions>(key: K, value: BuyerAssumptions[K]) => void;
  resetAssumptions: () => void;
}

const BuyerAssumptionsContext = createContext<BuyerAssumptionsContextValue | null>(null);

export function BuyerAssumptionsProvider({ children }: { children: ReactNode }) {
  const [assumptions, setAssumptions] = useState<BuyerAssumptions>(() => ({ ...DEFAULT_BUYER_ASSUMPTIONS }));
  const setAssumption = useCallback<BuyerAssumptionsContextValue['setAssumption']>(
    (key, nextValue) => setAssumptions((current) => ({ ...current, [key]: nextValue })),
    [],
  );
  const resetAssumptions = useCallback(() => setAssumptions({ ...DEFAULT_BUYER_ASSUMPTIONS }), []);
  const value = useMemo<BuyerAssumptionsContextValue>(() => ({ assumptions, setAssumption, resetAssumptions }), [assumptions, setAssumption, resetAssumptions]);
  return <BuyerAssumptionsContext.Provider value={value}>{children}</BuyerAssumptionsContext.Provider>;
}

export function useBuyerAssumptions(): BuyerAssumptionsContextValue {
  const value = useContext(BuyerAssumptionsContext);
  if (!value) throw new Error('useBuyerAssumptions must be used inside BuyerAssumptionsProvider');
  return value;
}

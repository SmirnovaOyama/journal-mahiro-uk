import React from 'react';
import { BlotterDoodle } from './BlotterDoodle';
import { CapsuleDoodle } from './CapsuleDoodle';
import { DropperDoodle } from './DropperDoodle';
import { GelDoodle } from './GelDoodle';
import { InjectionDoodle } from './InjectionDoodle';
import { PatchDoodle } from './PatchDoodle';
import { SprayDoodle } from './SprayDoodle';
import { TabletDoodle } from './TabletDoodle';

export type DosageForm =
  | 'capsule'
  | 'tablet'
  | 'injection'
  | 'gel'
  | 'patch'
  | 'blotter'
  | 'dropper'
  | 'spray';

export interface FormDoodleProps {
  form: DosageForm;
  size?: number;
  asleep?: boolean;
  className?: string;
}

const DOODLES: Record<DosageForm, React.FC<{ size?: number; asleep?: boolean; className?: string }>> = {
  capsule: CapsuleDoodle,
  tablet: TabletDoodle,
  injection: InjectionDoodle,
  gel: GelDoodle,
  patch: PatchDoodle,
  blotter: BlotterDoodle,
  dropper: DropperDoodle,
  spray: SprayDoodle,
};

export const FormDoodle: React.FC<FormDoodleProps> = ({ form, size = 2.25, asleep = false, className = '' }) => {
  const Doodle = DOODLES[form] ?? TabletDoodle;
  return <Doodle size={size} asleep={asleep} className={className} />;
};

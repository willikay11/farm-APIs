import type * as React from 'react';

/** Mode sets tap-target size: field = 64px (farm phone), owner = 48px. */
export type Mode = 'field' | 'owner';
export type Tone = 'ok' | 'warn' | 'danger' | 'info';
export type IconName = 'check' | 'warn' | 'danger' | 'info' | 'cloud' | 'cloudOff' | 'clock' | 'backspace' | 'checkCircle';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** filled = the one main action; tonal = secondary; outlined = alternative; text = low emphasis. Default filled. */
  variant?: 'filled' | 'tonal' | 'outlined' | 'text';
  /** Default field. */
  mode?: Mode;
  icon?: IconName;
  /** Full width. */
  block?: boolean;
}
export declare function Button(props: ButtonProps): React.ReactElement;

export interface StatusPillProps {
  /** Default ok. Every tone shows an icon with the words. */
  tone?: Tone;
  icon?: IconName;
  children: React.ReactNode;
}
export declare function StatusPill(props: StatusPillProps): React.ReactElement;

export interface SyncBadgeProps {
  state?: 'synced' | 'pending' | 'offline';
  /** Default sw (Kiswahili). */
  lang?: 'sw' | 'en';
  /** Overrides the default words for the state. */
  label?: string;
  /** e.g. "18:42". */
  time?: string;
}
export declare function SyncBadge(props: SyncBadgeProps): React.ReactElement;

export interface WorkerCardProps {
  name: string;
  /** Image URL; initials on red soil when absent. */
  photo?: string;
  kind?: 'salaried' | 'day';
  /** Daily target in kg for salaried workers (16, or 32 for a couple). */
  target?: number;
  /** Overrides the second line. */
  meta?: string;
  kgToday?: number;
  selected?: boolean;
  onClick?: () => void;
}
export declare function WorkerCard(props: WorkerCardProps): React.ReactElement;

export interface NumberPadProps {
  /** Controlled value as a string, e.g. "42.5". */
  value: string;
  onChange: (next: string) => void;
  unit?: string;
  label?: string;
  /** Digits after the point. Default 1. */
  decimals?: number;
  /** Max digits overall. Default 4. */
  maxDigits?: number;
  onDone?: () => void;
  doneLabel?: string;
  backLabel?: string;
}
export declare function NumberPad(props: NumberPadProps): React.ReactElement;

export interface StatCardProps {
  label: string;
  /** Pre-formatted, e.g. "1,434". */
  value: string;
  unit?: string;
  note?: string;
  status?: { tone: Tone; label: string };
}
export declare function StatCard(props: StatCardProps): React.ReactElement;

export interface AlertCardProps {
  tone?: Tone;
  title: string;
  time?: string;
  /** What happened and what to do. */
  children?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}
export declare function AlertCard(props: AlertCardProps): React.ReactElement;

export interface IconProps { name: IconName; className?: string }
export declare function Icon(props: IconProps): React.ReactElement;

declare global {
  interface Window {
    TeaFarmManager: {
      Button: typeof Button; StatusPill: typeof StatusPill; SyncBadge: typeof SyncBadge;
      WorkerCard: typeof WorkerCard; NumberPad: typeof NumberPad; StatCard: typeof StatCard;
      AlertCard: typeof AlertCard; Icon: typeof Icon;
    };
  }
}

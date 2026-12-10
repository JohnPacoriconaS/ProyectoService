'use client';

import { Children, cloneElement, isValidElement, useId, type ComponentProps, type ReactNode } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  Check,
  ChevronRight,
  Clock3,
  Copy,
  ExternalLink,
  History,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Moon,
  Monitor,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button as ShadcnButton } from '@/components/ui/button';
import { Badge as ShadcnBadge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import type { View } from '../types';

export type IconName =
  | 'overview' | 'systems' | 'integrations' | 'widget' | 'evaluations'
  | 'reports' | 'audit' | 'search' | 'bell' | 'plus' | 'arrow' | 'chevron'
  | 'logout' | 'settings' | 'external' | 'edit' | 'trash' | 'key' | 'copy'
  | 'close' | 'check' | 'refresh' | 'filter' | 'star' | 'clock' | 'users'
  | 'spark' | 'shield' | 'menu' | 'moon' | 'sun';

const icons: Record<IconName, LucideIcon> = {
  overview: LayoutDashboard,
  systems: Building2,
  integrations: Link2,
  widget: Monitor,
  evaluations: Sparkles,
  reports: BarChart3,
  audit: History,
  search: Search,
  bell: Bell,
  plus: Plus,
  arrow: ArrowRight,
  chevron: ChevronRight,
  logout: LogOut,
  settings: Settings,
  external: ExternalLink,
  edit: Pencil,
  trash: Trash2,
  key: KeyRound,
  copy: Copy,
  close: X,
  check: Check,
  refresh: RefreshCw,
  filter: SlidersHorizontal,
  star: Star,
  clock: Clock3,
  users: Users,
  spark: Sparkles,
  shield: ShieldCheck,
  menu: Menu,
  moon: Moon,
  sun: Sun,
};

export function Icon({
  name,
  size = 18,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const Component = icons[name];
  return <Component aria-hidden="true" className={className} size={size} strokeWidth={1.7} />;
}

type ButtonProps = Omit<ComponentProps<typeof ShadcnButton>, 'variant'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
};

export function Button({ variant = 'primary', ...props }: ButtonProps) {
  const variants = {
    primary: 'default',
    secondary: 'outline',
    ghost: 'ghost',
    danger: 'destructive',
  } as const;
  return <ShadcnButton variant={variants[variant]} {...props} />;
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'green' | 'amber' | 'rose' | 'blue';
}) {
  return (
    <ShadcnBadge variant="outline" className={`badge badge-${tone}`}>
      <span className="badge-dot" aria-hidden="true" />
      {children}
    </ShadcnBadge>
  );
}

export function Modal({
  title,
  description,
  onClose,
  children,
  wide = false,
  className = "",
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  className?: string;
}) {
  const preview = className.includes('report-preview-modal');
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={`modal ${wide ? 'w-[min(650px,calc(100vw-32px))]' : 'w-[min(460px,calc(100vw-32px))]'} gap-4 rounded-[15px] border border-border p-6 shadow-2xl ${preview ? '!h-[min(84dvh,850px)] !w-[min(92vw,1200px)] !max-w-none grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden p-5 max-[540px]:!h-[88dvh] max-[540px]:!w-[calc(100vw-20px)] max-[540px]:p-3.5' : 'max-h-[calc(100dvh-32px)] overflow-y-auto'} ${className}`}>
        <div className={preview ? 'contents' : undefined}>
          <DialogHeader className="modal-heading">
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const control = Children.only(children);
  const labeledControl = isValidElement<{ id?: string; 'aria-describedby'?: string }>(control)
    ? cloneElement(control, {
        id: control.props.id ?? id,
        'aria-describedby': [control.props['aria-describedby'], hintId].filter(Boolean).join(' ') || undefined,
      })
    : control;

  return (
    <div className="field">
      <Label htmlFor={id} className="field-label">{label}</Label>
      {labeledControl}
      {hint && <span className="field-hint" id={hintId}>{hint}</span>}
    </div>
  );
}

export function TextInput(props: ComponentProps<typeof Input>) {
  return <Input {...props} />;
}

export function SelectInput(props: ComponentProps<typeof NativeSelect>) {
  return <NativeSelect {...props} />;
}

export function TextArea(props: ComponentProps<typeof Textarea>) {
  return <Textarea {...props} />;
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name="spark" size={21} /></span>
      <h3>{title}</h3>
      <p>{message}</p>
      {action}
    </div>
  );
}

export function ErrorPanel({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="error-panel" role="alert">
      <div><strong>No se pudo cargar la información</strong><p>{message}</p></div>
      {retry && <Button variant="secondary" onClick={retry}><Icon name="refresh" size={15} /> Reintentar</Button>}
    </div>
  );
}

export function Spinner() {
  return <div className="loading-state" role="status"><span className="spinner" /> Cargando datos…</div>;
}

export function formatDate(value: string, withTime = false) {
  return new Intl.DateTimeFormat(
    'es-BO',
    withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' },
  ).format(new Date(value));
}

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado';
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  return (
    <div className="pagination">
      <span>Página <b>{page}</b> de <b>{totalPages}</b></span>
      <div>
        <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Anterior</Button>
        <Button variant="secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Siguiente <Icon name="arrow" size={14} /></Button>
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  detail,
  icon,
  tint,
  change,
}: {
  label: string;
  value: string;
  detail: string;
  icon: IconName;
  tint: string;
  change: string;
}) {
  return (
    <article className="stat-card">
      <div className="stat-top"><span className="stat-label">{label}</span><span className={`stat-icon ${tint}`}><Icon name={icon} size={17} /></span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-bottom"><span>{detail}</span><span className="stat-change">{change}</span></div>
    </article>
  );
}

export type { View };

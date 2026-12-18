import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export const fieldClass =
  "min-h-11 w-full rounded-lg border border-[var(--shell-line)] bg-[var(--shell-fill)] px-3 text-[14px] leading-5 text-[var(--shell-ink)] outline-none placeholder:text-[var(--shell-muted)] focus:border-[var(--shell-accent)] disabled:opacity-40";

export const cardClass =
  "rounded-2xl border border-[var(--shell-line)] bg-[var(--shell-field)] shadow-sm";

export const textLinkClass =
  "inline-flex min-h-11 items-center gap-1 text-[12px] font-medium text-[var(--shell-accent)]";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function ProjectPage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <main className={cn("min-h-0 flex-1 overflow-auto", className)}>
      {children}
    </main>
  );
}

export function ProjectLoading({ children }: { children: ReactNode }) {
  return (
    <p className="px-5 py-6 text-[17px] leading-[22px] text-[var(--shell-muted)] sm:px-8 sm:py-8">
      {children}
    </p>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="section-heading flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2>{title}</h2>
        {description ? (
          <p className="mt-1 max-w-3xl text-[13px] leading-[18px] text-[var(--shell-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions}
    </div>
  );
}

export function Section({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn(cardClass, "p-6", className)}>{children}</section>
  );
}

export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={cn("text-[15px] font-semibold leading-5 text-[var(--shell-ink)]", className)}>
      {children}
    </h2>
  );
}

export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-[12px] font-medium leading-4 text-[var(--shell-ink)]">
        {label}
      </span>
      {children}
    </label>
  );
}

export function PrimaryButton({ className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--shell-accent)] px-4 text-[14px] font-medium text-[var(--shell-on-accent)] disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

export function SecondaryButton({ className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--shell-line)] bg-[var(--shell-field)] px-4 text-[14px] font-medium text-[var(--shell-ink)] disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

export function DestructiveButton({ className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold text-[var(--shell-danger)] disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

export function IconButton({
  label,
  className,
  type = "button",
  ...props
}: ButtonProps & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-full text-[var(--shell-ink)] disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <p role="alert" className="text-[var(--shell-danger)]">{children}</p>;
}

export function ProgressRing({ value, total, label }: { value: number; total: number; label: string }) {
  const percent = total > 0 ? Math.min(100, Math.round(value * 100 / total)) : 0;
  return (
    <div className="home-ring" style={{ background: `conic-gradient(var(--shell-ok) ${percent}%, var(--shell-fill) 0)` }}>
      <div><strong>{percent}%</strong>{label}</div>
    </div>
  );
}

export function EmptyPanel({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="section-empty">
      <span aria-hidden>{icon}</span>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function Sheet({
  title,
  description,
  onClose,
  children,
  titleId = "project-sheet-title",
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
  titleId?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} aria-labelledby={titleId} onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className="home-panel m-auto max-h-[90dvh] w-[min(92vw,28rem)] overflow-auto text-[var(--shell-muted)] backdrop:bg-black/50">
      <div className="p-5">
        <h2 id={titleId}>{title}</h2>
        <p className="mt-1">{description}</p>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  );
}

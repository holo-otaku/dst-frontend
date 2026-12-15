import {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  forwardRef,
  useEffect,
  useRef,
} from "react";

/** 取代 react-bootstrap 的小型 Tailwind 元件。 */

const cx = (...classes: (string | false | null | undefined)[]) =>
  classes.filter(Boolean).join(" ");

const variants = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  secondary: "bg-gray-500 text-white hover:bg-gray-600",
  success: "bg-green-600 text-white hover:bg-green-700",
  danger: "bg-red-600 text-white hover:bg-red-700",
  warning: "bg-amber-400 text-gray-900 hover:bg-amber-500",
  info: "bg-cyan-500 text-gray-900 hover:bg-cyan-600",
  "outline-danger":
    "border border-red-600 text-red-600 hover:bg-red-600 hover:text-white",
  "outline-secondary":
    "border border-gray-500 text-gray-600 hover:bg-gray-500 hover:text-white dark:text-gray-300",
};

export type ButtonVariant = keyof typeof variants;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
}

export const Button = ({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) => (
  <button
    type={type}
    className={cx(
      "inline-flex items-center justify-center gap-1 rounded-md font-medium whitespace-nowrap transition-colors",
      "focus-visible:ring-primary/50 focus-visible:ring-4 focus-visible:outline-none",
      "disabled:pointer-events-none disabled:opacity-60",
      size === "sm" ? "px-2 py-1 text-sm" : "px-3 py-1.5",
      variants[variant],
      className
    )}
    {...props}
  />
);

export const controlClass = (invalid?: boolean, className?: string) =>
  cx(
    "block w-full min-w-0 rounded-md border bg-white px-3 py-1.5 text-gray-900",
    "dark:bg-gray-800 dark:text-gray-100",
    "focus:ring-primary/30 focus:border-primary focus:ring-4 focus:outline-none",
    "disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700",
    invalid ? "border-red-600" : "border-gray-300 dark:border-gray-600",
    // required 欄位：使用者動過之後才顯示錯誤（:user-invalid），一進頁面不會整片紅
    "user-invalid:border-red-600",
    className
  );

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ invalid, className, ...props }, ref) => (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={controlClass(invalid, className)}
      {...props}
    />
  )
);
Input.displayName = "Input";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = ({ invalid, className, ...props }: SelectProps) => (
  <select
    aria-invalid={invalid || undefined}
    className={controlClass(invalid, cx("pr-8", className))}
    {...props}
  />
);

/** 前面帶標籤的輸入列（原 InputGroup）；子元素的圓角在這裡接起來。 */
export const InputGroup = ({
  label,
  children,
  className,
}: {
  label?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={cx(
      "flex w-full items-stretch",
      "[&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none [&>*:not(:first-child)]:-ml-px",
      className
    )}
  >
    {label !== undefined && (
      <span className="flex items-center rounded-md border border-gray-300 bg-gray-100 px-3 whitespace-nowrap dark:border-gray-600 dark:bg-gray-700">
        {label}
      </span>
    )}
    {children}
  </div>
);

export const Switch = ({
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) => (
  <input
    type="checkbox"
    role="switch"
    className={cx(
      "relative h-6 w-11 cursor-pointer appearance-none rounded-full border border-gray-300 bg-gray-200 transition-colors",
      "after:absolute after:top-0.5 after:left-0.5 after:h-4.5 after:w-4.5 after:rounded-full after:bg-white after:shadow after:transition-transform",
      "checked:border-primary checked:bg-primary checked:after:translate-x-5",
      "disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700",
      className
    )}
    {...props}
  />
);

/** 表格樣式（原 Table striped bordered hover）。 */
export const tableClass = (hover = false) =>
  cx(
    "w-full border-collapse text-left",
    "[&_td]:border [&_td]:border-gray-200 [&_td]:p-2 [&_th]:border [&_th]:border-gray-200 [&_th]:p-2",
    "dark:[&_td]:border-gray-700 dark:[&_th]:border-gray-700",
    "[&_tbody_tr:nth-child(odd)]:bg-gray-50 dark:[&_tbody_tr:nth-child(odd)]:bg-gray-800/60",
    hover &&
      "[&_tbody_tr:hover]:bg-gray-100 dark:[&_tbody_tr:hover]:bg-gray-700/60"
  );

/** 表格外包一層可橫向捲動的容器，窄螢幕不會撐破頁面。 */
export const Table = ({
  hover,
  children,
}: {
  hover?: boolean;
  children: ReactNode;
}) => (
  <div className="overflow-x-auto">
    <table className={tableClass(hover)}>{children}</table>
  </div>
);

export const Alert = ({ children }: { children: ReactNode }) => (
  <div
    role="alert"
    className="rounded-md border border-cyan-200 bg-cyan-50 px-4 py-3 text-cyan-900 dark:border-cyan-800 dark:bg-cyan-950 dark:text-cyan-100"
  >
    {children}
  </div>
);

/** 原生 <dialog> 的 modal；沒給 onHide 時不能用 Esc 關閉。 */
export const Modal = ({
  show,
  onHide,
  title,
  children,
  footer,
}: {
  show: boolean;
  onHide?: () => void;
  title: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (show && !dialog.open) dialog.showModal();
    if (!show && dialog.open) dialog.close();
  }, [show]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onHide?.();
      }}
      // Chrome 連按 Esc 時 cancel 擋不住；被原生關掉而 show 仍為 true 就交給 onHide，沒有就重新打開
      onClose={() => {
        if (!show) return;
        if (onHide) onHide();
        else ref.current?.showModal();
      }}
      className="m-auto w-full max-w-lg rounded-lg bg-white p-0 text-gray-900 shadow-xl backdrop:bg-black/50 dark:bg-gray-800 dark:text-gray-100"
    >
      {show && (
        <ModalContent {...{ onHide, title, footer }}>{children}</ModalContent>
      )}
    </dialog>
  );
};

export const ModalContent = ({
  onHide,
  title,
  children,
  footer,
}: {
  onHide?: () => void;
  title: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) => (
  <>
    <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
      <h2 className="text-xl font-medium">{title}</h2>
      {onHide && (
        <button
          type="button"
          aria-label="Close"
          onClick={onHide}
          className="-m-2 p-2 text-2xl leading-none text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
        >
          ×
        </button>
      )}
    </div>
    <div className="px-4 py-4">{children}</div>
    <div className="flex justify-end gap-2 border-t border-gray-200 px-4 py-3 dark:border-gray-700">
      {footer}
    </div>
  </>
);

/** 頁面內容外框（原 Container fluid + Stack gap-3 mt-2）。 */
export const Page = ({ children }: { children: ReactNode }) => (
  <div className="mt-2 flex flex-col gap-3 px-3">{children}</div>
);

/** 表單底部「送出 / 取消」那排。 */
export const Actions = ({ children }: { children: ReactNode }) => (
  <div className="mt-3 flex justify-end gap-3">{children}</div>
);

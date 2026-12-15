import RingLoader from "react-spinners/RingLoader";

/** 全頁載入遮罩；整個 app 共用同一個 spinner。 */
const Backdrop = ({ show }: { show: boolean }) =>
  show && (
    <div
      role="status"
      aria-label="載入中"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/20"
    >
      <RingLoader color="var(--color-primary)" />
    </div>
  );

export default Backdrop;

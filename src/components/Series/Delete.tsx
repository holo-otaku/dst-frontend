import React from "react";
import { Button, Modal } from "../ui";

interface ConfirmDeleteModalProps {
  show: boolean;
  onHide: () => void;
  onConfirm: () => void;
}

const Delete: React.FC<ConfirmDeleteModalProps> = ({
  show,
  onHide,
  onConfirm,
}) => {
  return (
    <Modal
      show={show}
      onHide={onHide}
      title="確定刪除此系列?"
      footer={
        <>
          <Button variant="secondary" onClick={onHide}>
            取消
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            確定
          </Button>
        </>
      }
    >
      <p>刪除後無法復原，請確認是否執行此動作</p>
    </Modal>
  );
};

export default Delete;

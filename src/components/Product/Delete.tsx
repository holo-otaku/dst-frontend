import { useEffect } from "react";
import { Button, ModalContent } from "../ui";
import { useNavigate, useParams } from "react-router-dom";
import Backdrop from "../Backdrop/Backdrop";
import RingLoader from "react-spinners/RingLoader";
import useDeleteProduct from "../../hooks/useDeleteProduct";

export const Delete = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { loading, error, deleteProduct } = useDeleteProduct();

  useEffect(() => {
    if (!error) return;
    alert("刪除失敗" + error.response?.data?.msg);
  }, [error]);

  if (!id) {
    alert("無效的產品ID");
    navigate(-1);
    return;
  }

  return (
    <div className="mx-auto mt-4 w-full max-w-lg rounded-lg border border-gray-200 shadow-sm dark:border-gray-700">
      <Backdrop show={loading}>
        <RingLoader color="#36d7b7" />
      </Backdrop>
      <ModalContent
        onHide={() => navigate(-1)}
        title="確定刪除此產品?"
        footer={
          <>
            <Button variant="secondary" onClick={() => navigate(-1)}>
              取消
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                deleteProduct({ data: { itemId: [parseInt(id)] } }).then(() =>
                  navigate("/products")
                )
              }
            >
              確定
            </Button>
          </>
        }
      >
        <p>刪除後無法復原，請確認是否執行此動作</p>
      </ModalContent>
    </div>
  );
};

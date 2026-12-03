import { Button, Input } from "../ui";
import { useNavigate } from "react-router-dom";

export const Controls = () => {
  const navigate = useNavigate();

  const handleSearch = () => {
    navigate("search");
  };

  return (
    <div className="flex gap-4">
      <div className="w-1/2 md:w-1/3">
        <Input type="text" placeholder="輸入查詢內容" />
      </div>
      <div className="flex">
        <Button variant="primary" className="mx-1" onClick={handleSearch}>
          查詢
        </Button>
      </div>
    </div>
  );
};

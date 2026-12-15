import { Page } from "../ui";
import { Outlet } from "react-router-dom";

const Product = () => {
  return (
    <Page>
      <Outlet />
    </Page>
  );
};

export { Create } from "./Create";
export { Edit } from "./Edit";
export { Search } from "./Search";
export { Delete } from "./Delete";
export default Product;

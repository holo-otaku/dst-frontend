import { Page } from "../ui";
import { Outlet } from "react-router-dom";

const Account = () => {
  return (
    <Page>
      <Outlet />
    </Page>
  );
};

export { Search } from "./Search";
export { Create } from "./Create";
export { Edit } from "./Edit";
export default Account;

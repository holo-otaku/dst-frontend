import { Page } from "../ui";
import { Outlet } from "react-router-dom";

const Role = () => {
  return (
    <Page>
      <Outlet />
    </Page>
  );
};

export { Search } from "./Search";
export { Create } from "./Create";
export { Edit } from "./Edit";
export default Role;

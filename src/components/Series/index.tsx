import { Page } from "../ui";
import { Outlet } from "react-router-dom";

const Series = () => {
  return (
    <Page>
      <Outlet />
    </Page>
  );
};

export default Series;
export { Management } from "./Management";
export { Create } from "./Create";
export { Edit } from "./Edit";

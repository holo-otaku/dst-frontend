import { Page, tableClass } from "../ui";
import useAxios from "axios-hooks";
import { useEffect } from "react";
import { IActivityLogResponse } from "./Interface";
import Backdrop from "../Backdrop/Backdrop";
import { HashLoader } from "react-spinners";
import { get } from "lodash";
import { usePaginate } from "../../hooks";
import { Pagination } from "../Pagination";

const MAX_PER_PAGE_LIMIT = 25;

const ActivityLog = () => {
  const [{ data: activityLog, loading }, fetchLog] =
    useAxios<IActivityLogResponse>({
      url: "/log",
      method: "GET",
    });
  const [PaginateState, PaginateAction] = usePaginate({
    total: get(activityLog, "totalCount", 0),
    limit: MAX_PER_PAGE_LIMIT,
  });

  useEffect(() => {
    if (activityLog) {
      PaginateAction.changeTotal(activityLog.totalCount);
    }
  }, [activityLog]);

  useEffect(() => {
    fetchLog({
      params: {
        page: PaginateState.currentPage,
        limit: PaginateState.limit,
      },
    });
    return () => {};
  }, [fetchLog, PaginateState.currentPage, PaginateState.limit]);

  const { currentPage, availablePages } = PaginateState;
  const logs = get(activityLog, "data", []) as IActivityLogResponse["data"];

  return (
    <Page>
      {loading && (
        <Backdrop show={loading}>
          <HashLoader color="#36d7b7" />
        </Backdrop>
      )}
      <LogTable data={logs} />
      <div>
        <Pagination
          {...{
            currentPage,
            availablePages,
            ...PaginateAction,
          }}
        />
      </div>
    </Page>
  );
};

interface ILogTableProps {
  data: IActivityLogResponse["data"];
}

const LogTable = ({ data }: ILogTableProps) => (
  <table className={tableClass()}>
    <thead>
      <tr>
        <th>路徑</th>
        <th>方法</th>
        <th>資料</th>
        <th>使用者</th>
        <th>狀態</th>
        <th>IP</th>
        <th>時間</th>
      </tr>
    </thead>
    <tbody>
      {data.map((log, index) => (
        <tr key={index}>
          <td>{log.url}</td>
          <td>{log.method}</td>
          <td>{JSON.stringify(get(log, "payload", {}))}</td>
          <td>{log.userName}</td>
          {/* 401/403 = 登入失敗或被權限擋下 */}
          <td
            className={(log.status ?? 0) >= 400 ? "font-bold text-red-600" : ""}
          >
            {log.status}
          </td>
          <td title={log.userAgent ?? undefined}>{log.ip}</td>
          <td>{log.createdAt}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

export default ActivityLog;

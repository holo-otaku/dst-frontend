import { Button, Table } from "../ui";
import { UserData } from "./Interfaces";
import { useNavigate } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../../context";

interface AccountTableProps {
  accounts: UserData[];
  onDeleteAccount: (accountId: number) => void;
  onEnableAccount: (accountId: number) => void;
}

const AccountTable = ({
  accounts,
  onDeleteAccount,
  onEnableAccount,
}: AccountTableProps) => {
  const navigate = useNavigate();
  const { getPayload } = useContext(AuthContext);
  const { permissions = [] } = getPayload();
  const editable = permissions.includes("user.edit");
  const deletable = permissions.includes("user.delete");

  return (
    <div>
      <Table hover>
        <thead>
          <tr>
            <th>ID</th>
            <th>角色</th>
            <th>使用者名稱</th>
            <th>狀態</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr
              key={account.id}
              onDoubleClick={() => navigate(`${account.id}/edit`)}
            >
              <td>{account.id}</td>
              <td>{account.role}</td>
              <td>{account.userName}</td>
              <td className={account.isDisabled ? "text-gray-500" : ""}>
                {account.isDisabled ? "已停用" : "啟用中"}
              </td>
              <td>
                <Button
                  variant={editable ? "primary" : "secondary"}
                  disabled={!editable}
                  size="sm"
                  className="mx-1"
                  onClick={() => navigate(`${account.id}/edit`)}
                >
                  編輯
                </Button>
                <Button
                  variant="outline-secondary"
                  disabled={!deletable}
                  size="sm"
                  className="mx-1"
                  onClick={() =>
                    account.isDisabled
                      ? onEnableAccount(account.id)
                      : onDeleteAccount(account.id)
                  }
                >
                  {account.isDisabled ? "啟用" : "停用"}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
};

export default AccountTable;

import { Table } from "../ui";
import React from "react";
import { PermissionData } from "./Interfaces";

// 權限 key 的顯示名稱；沒列到的照原 key 顯示
const CATEGORY_LABELS: Record<string, string> = {
  user: "帳號",
  role: "角色",
  series: "系列",
  product: "產品",
  archive: "封存",
  "limit-field": "限制欄位",
  log: "操作記錄",
  export: "匯出",
};
const ACTION_LABELS: Record<string, string> = {
  read: "查看",
  create: "新增",
  edit: "編輯",
  delete: "刪除",
};

interface PermissionTableProps {
  permissions: PermissionData[];
  rolePermissionIds: number[];
  setRolePermissionIds: React.Dispatch<React.SetStateAction<number[]>>;
}

const PermissionTable: React.FC<PermissionTableProps> = ({
  permissions,
  rolePermissionIds,
  setRolePermissionIds,
}) => {
  const groupedPermissions: Record<string, PermissionData[]> = {};

  permissions.forEach((permission) => {
    const [category] = permission.name.split(".");
    if (!groupedPermissions[category]) {
      groupedPermissions[category] = [];
    }
    groupedPermissions[category].push(permission);
  });

  const handleSelectCategory = (category: string) => {
    const selectedCategoryPermissions = groupedPermissions[category];
    if (!selectedCategoryPermissions) return;

    const selectedCategoryPermissionIds = selectedCategoryPermissions.map(
      (permission) => permission.id
    );

    if (
      selectedCategoryPermissionIds.every((id) =>
        rolePermissionIds.includes(id)
      )
    ) {
      setRolePermissionIds(
        rolePermissionIds.filter(
          (id) => !selectedCategoryPermissionIds.includes(id)
        )
      );
    } else {
      setRolePermissionIds((prevIds) =>
        Array.from(new Set([...prevIds, ...selectedCategoryPermissionIds]))
      );
    }
  };

  const handlePermissionChange = (permissionId: number) => {
    if (rolePermissionIds.includes(permissionId)) {
      setRolePermissionIds(
        rolePermissionIds.filter((id) => id !== permissionId)
      );
    } else {
      setRolePermissionIds([...rolePermissionIds, permissionId]);
    }
  };

  return (
    <Table>
      <thead>
        <tr>
          <th style={{ width: "30%" }}>大功能</th>
          <th>權限</th>
        </tr>
      </thead>
      <tbody>
        {Object.keys(groupedPermissions).map((category) => (
          <tr key={category}>
            <td>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  className="accent-primary h-4 w-4"
                  checked={groupedPermissions[category].every((permission) =>
                    rolePermissionIds.includes(permission.id)
                  )}
                  onChange={() => handleSelectCategory(category)}
                />
                {CATEGORY_LABELS[category] ?? category}
              </label>
            </td>
            <td>
              <div className="flex flex-wrap gap-y-1">
                {groupedPermissions[category].map((permission, subIndex) => (
                  <React.Fragment key={permission.id}>
                    {subIndex > 0 && (
                      <span
                        aria-hidden
                        className="mx-1.5 w-px self-stretch bg-gray-300 dark:bg-gray-600"
                      />
                    )}
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="accent-primary h-4 w-4"
                        aria-label={`${CATEGORY_LABELS[category] ?? category} ${ACTION_LABELS[permission.name.split(".")[1]] ?? permission.name.split(".")[1]}`}
                        checked={rolePermissionIds.includes(permission.id)}
                        onChange={() => handlePermissionChange(permission.id)}
                      />
                      {ACTION_LABELS[permission.name.split(".")[1]] ??
                        permission.name.split(".")[1]}
                    </label>
                  </React.Fragment>
                ))}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
};

export default PermissionTable;

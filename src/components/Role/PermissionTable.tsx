import { Table } from "../ui";
import React from "react";
import { PermissionData } from "./Interfaces";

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
                  aria-label={category}
                  checked={groupedPermissions[category].every((permission) =>
                    rolePermissionIds.includes(permission.id)
                  )}
                  onChange={() => handleSelectCategory(category)}
                />
                {category}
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
                        aria-label={permission.name}
                        checked={rolePermissionIds.includes(permission.id)}
                        onChange={() => handlePermissionChange(permission.id)}
                      />
                      {permission.name.split(".")[1]}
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

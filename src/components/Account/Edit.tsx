import { useState, useMemo } from "react";
import { Button, Input, Select, InputGroup } from "../ui";
import useAxios from "axios-hooks";
import { ScaleLoader } from "react-spinners";
import { useNavigate, useParams } from "react-router-dom";
import Backdrop from "../Backdrop/Backdrop";
import { RoleResponse } from "./Interfaces";
import { UserResponse, CreateUserPayload } from "./Interfaces";
import { AxiosError } from "axios";

export const Edit = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [{ data: userResponse, loading: userLoading }] = useAxios<UserResponse>(
    {
      url: `/user/${id}`,
      method: "GET",
    }
  );

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState("");
  const [isInitialized, setIsInitialized] = useState(false);

  if (userResponse && !isInitialized) {
    setUsername(userResponse.data.userName);
    setRoleId(userResponse.data.roleId.toString());
    setIsInitialized(true);
  }

  const [{ loading: editLoading }, editUser] = useAxios<UserResponse>(
    {
      url: `/user/${id}`,
      method: "PATCH",
    },
    {
      manual: true,
    }
  );

  const [{ data: roleResponse, loading: roleLoading }] = useAxios<RoleResponse>(
    {
      url: "/role",
      method: "GET",
      params: {
        limit: 100,
      },
    }
  );

  const roles = useMemo(() => roleResponse?.data ?? [], [roleResponse]);

  const handleSubmit = () => {
    const payload: CreateUserPayload = {
      username,
      password,
      roleId,
    };
    editUser({
      data: payload,
    })
      .then(() => navigate("/accounts"))
      .catch((e) =>
        alert(
          (e as AxiosError<APIError>).response?.data.msg || (e as Error).message
        )
      );
  };

  const isValidPayload = username !== "" && roleId !== "";
  const pageLoading = userLoading || roleLoading || editLoading;

  return (
    <div className="flex flex-col gap-2">
      <Backdrop show={pageLoading}>
        <ScaleLoader color="#36d7b7" />
      </Backdrop>
      <div className="flex gap-3">
        <InputGroup label="名稱">
          <Input
            aria-label="名稱"
            invalid={username === ""}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </InputGroup>
      </div>
      <div className="flex gap-3">
        <InputGroup label="密碼">
          <Input
            aria-label="密碼"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </InputGroup>
      </div>
      <div className="flex gap-3">
        <InputGroup label="角色">
          <Select
            aria-label="角色"
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
          >
            <option value="">選擇角色</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id.toString()}>
                {role.name}
              </option>
            ))}
          </Select>
        </InputGroup>
      </div>
      <div className="mt-3 flex gap-3">
        <div className="grow" />
        <Button
          variant="primary"
          disabled={!isValidPayload}
          onClick={handleSubmit}
        >
          更新
        </Button>
        <Button variant="outline-warning" onClick={() => navigate("/accounts")}>
          取消
        </Button>
      </div>
    </div>
  );
};

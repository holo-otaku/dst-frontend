import { Button, Input } from "../ui";
import useAxios from "axios-hooks";
import { useContext, useRef, useEffect } from "react";
import { AuthContext } from "../../context";
import { get } from "lodash";
import Backdrop from "../Backdrop/Backdrop";
import { useNavigate } from "react-router-dom";

interface LoginResponse {
  code: number;
  data: {
    accessToken: string;
  };
  msg: string;
}

interface LoginRequest {
  username: string;
  password: string;
}

const Login = () => {
  const navigate = useNavigate();
  const [{ data, loading, error }, doLogin] = useAxios<
    LoginResponse,
    LoginRequest,
    APIResponse
  >(
    {
      url: "/login",
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    },
    { manual: true }
  );
  const { login, isAuthenticated } = useContext(AuthContext);

  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const handleLogin = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    if (usernameRef.current && passwordRef.current) {
      const requestData: LoginRequest = {
        username: get(usernameRef, "current.value", ""),
        password: get(passwordRef, "current.value", ""),
      };

      void doLogin({
        data: requestData,
      });
    }
  };

  useEffect(() => {
    if (data) {
      const token = get(data, "data.accessToken", "");
      login(token);
    }
  }, [data, login]);

  useEffect(() => {
    if (isAuthenticated()) {
      navigate("/series");
    }
  }, [isAuthenticated]);

  const pageLoading = loading;

  return (
    <div className="-mt-(--app-navbar-height) flex min-h-screen flex-col items-center justify-center px-3">
      <h1 className="mb-2 text-4xl font-medium">DST System</h1>
      <Backdrop show={pageLoading} />
      <form className="flex w-full max-w-xs flex-col gap-3">
        {error && (
          <p
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
          >
            登入失敗: {error.response?.data.msg ?? "請稍後再試"}
          </p>
        )}
        <div>
          <label htmlFor="formUsername" className="mb-2 block">
            使用者名稱
          </label>
          <Input
            id="formUsername"
            type="text"
            autoComplete="username"
            ref={usernameRef}
          />
        </div>
        <div>
          <label htmlFor="formPassword" className="mb-2 block">
            密碼
          </label>
          <Input
            id="formPassword"
            type="password"
            autoComplete="current-password"
            ref={passwordRef}
          />
        </div>
        <div>
          <Button type="submit" onClick={handleLogin}>
            登入
          </Button>
        </div>
      </form>
    </div>
  );
};

export default Login;

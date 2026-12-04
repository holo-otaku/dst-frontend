import { Link } from "react-router-dom";
import { FaBars, FaMoon, FaSun } from "react-icons/fa";
import { useContext, useEffect, useRef, useState } from "react";
import { AuthContext, ColorModeContext } from "../../context";
import { MdLogout } from "react-icons/md";

interface NavTreeItem {
  title: string;
  permission: string;
  path?: string;
  children: {
    title: string;
    path: string;
    permission: string;
  }[];
}

const NavTree: NavTreeItem[] = [
  {
    title: "人員",
    permission: "user.read",
    children: [
      { title: "查詢", path: "/accounts", permission: "user.read" },
      { title: "新增", path: "/accounts/create", permission: "user.create" },
    ],
  },
  {
    title: "角色",
    permission: "role.read",
    children: [
      { title: "查詢", path: "/roles", permission: "role.read" },
      { title: "新增", path: "/roles/create", permission: "role.create" },
    ],
  },
  {
    title: "系列",
    permission: "series.read",
    children: [
      { title: "查詢", path: "/series", permission: "series.read" },
      { title: "新增", path: "/series/create", permission: "series.create" },
    ],
  },
  {
    title: "產品",
    permission: "product.read",
    children: [
      { title: "查詢", path: "/products", permission: "product.read" },
      { title: "新增", path: "/products/create", permission: "product.create" },
    ],
  },
  {
    title: "匯出",
    permission: "export.read",
    children: [
      { title: "Action", path: "#action/3.1", permission: "export.read" },
    ],
  },
  {
    title: "操作記錄",
    permission: "log.read",
    path: "/activity-log",
    children: [],
  },
];

const linkClass =
  "block rounded-md px-3 py-2 text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white";

const MyNavbar: React.FC = () => {
  const { colorMode, toggleColorMode } = useContext(ColorModeContext);
  const { logout, getPayload } = useContext(AuthContext);
  const { permissions = [] } = getPayload();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  // 點選單外面或按 Esc 關閉下拉選單
  useEffect(() => {
    if (!openMenu) return;
    const onClick = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenMenu(null);
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);

  const close = () => {
    setOpenMenu(null);
    setExpanded(false);
  };

  return (
    <nav
      ref={navRef}
      className="fixed inset-x-0 top-0 z-30 border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800"
    >
      <div className="flex min-h-(--app-navbar-height) flex-wrap items-center px-3">
        <Link to="/" className="mr-4 text-xl font-medium" onClick={close}>
          DST
        </Link>
        <button
          type="button"
          className="ml-auto rounded-md border border-gray-300 p-2 lg:hidden dark:border-gray-600"
          aria-label="切換選單"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          <FaBars />
        </button>
        <div
          className={`${expanded ? "flex" : "hidden"} w-full flex-col pb-2 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:pb-0`}
        >
          <ul className="flex flex-col lg:mr-auto lg:flex-row">
            {NavTree.filter((item) =>
              permissions.includes(item.permission)
            ).map((navItem) => (
              <li key={navItem.title} className="relative">
                {navItem.children.length > 0 ? (
                  <>
                    <button
                      type="button"
                      className={`${linkClass} after:ml-1 after:content-['▾']`}
                      aria-expanded={openMenu === navItem.title}
                      aria-haspopup="true"
                      aria-controls={`nav-menu-${navItem.permission}`}
                      onClick={() =>
                        setOpenMenu((m) =>
                          m === navItem.title ? null : navItem.title
                        )
                      }
                    >
                      {navItem.title}
                    </button>
                    {openMenu === navItem.title && (
                      <ul
                        id={`nav-menu-${navItem.permission}`}
                        className="z-40 min-w-40 rounded-md border border-gray-200 bg-white py-1 shadow-lg lg:absolute lg:left-0 lg:mt-1 dark:border-gray-700 dark:bg-gray-800"
                      >
                        {navItem.children
                          .filter((child) =>
                            permissions.includes(child.permission)
                          )
                          .map((child) => (
                            <li key={child.path}>
                              <Link
                                to={child.path}
                                onClick={close}
                                className="block px-4 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700"
                              >
                                {child.title}
                              </Link>
                            </li>
                          ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <Link
                    to={navItem.path!}
                    className={linkClass}
                    onClick={close}
                  >
                    {navItem.title}
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <div className="flex items-center">
            <button
              type="button"
              className={`${linkClass} mx-2`}
              onClick={toggleColorMode}
              aria-label="切換深色模式"
            >
              {colorMode === "light" ? <FaMoon /> : <FaSun />}
            </button>
            <button
              type="button"
              className={linkClass}
              onClick={() => logout()}
              aria-label="登出"
              title="登出"
            >
              <MdLogout />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default MyNavbar;

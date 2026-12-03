import { UIMatch, useMatches, useNavigate } from "react-router-dom";

interface IMatchHandle {
  crumb: string | undefined;
}

const MyBreadcrumb = () => {
  const matches = useMatches() as UIMatch<unknown, IMatchHandle>[];
  const navigate = useNavigate();
  const breadcrumbs = matches
    .map((match) => ({
      crumb: match.handle?.crumb,
      path: match.pathname,
    }))
    .filter((data) => data.crumb);

  return (
    <nav aria-label="breadcrumb" className="px-3 pt-2">
      <ol className="mb-4 flex flex-wrap">
        {breadcrumbs.map((breadcrumb, index) => {
          const active = index === breadcrumbs.length - 1;
          return (
            <li
              key={index}
              className="flex before:px-2 before:text-gray-500 first:before:content-none before:content-['/']"
            >
              {active ? (
                <span aria-current="page" className="text-gray-500">
                  {breadcrumb.crumb}
                </span>
              ) : (
                <button
                  type="button"
                  className="text-primary hover:underline"
                  onClick={() => navigate(breadcrumb.path)}
                >
                  {breadcrumb.crumb}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default MyBreadcrumb;

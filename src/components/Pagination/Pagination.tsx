export interface PaginationProps {
  currentPage: number;
  availablePages: Array<number | "...">;
  goto: (page: number) => void;
  first: () => void;
  previous: () => void;
  next: () => void;
  last: () => void;
}

const item =
  "flex min-w-9 items-center justify-center border border-gray-300 px-3 py-1.5 dark:border-gray-600";
const button = `${item} text-primary hover:bg-gray-100 dark:text-violet-300 dark:hover:bg-gray-700`;

const MyPagination = ({
  currentPage,
  availablePages,
  goto,
  first,
  previous,
  next,
  last,
}: PaginationProps) => (
  <nav aria-label="pagination" className="mt-2 flex justify-center">
    <ul className="mb-4 flex -space-x-px [&>li:first-child>*]:rounded-l-md [&>li:last-child>*]:rounded-r-md">
      <li className="contents">
        <button
          type="button"
          className={button}
          onClick={first}
          aria-label="First"
        >
          «
        </button>
      </li>
      <li className="contents">
        <button
          type="button"
          className={button}
          onClick={previous}
          aria-label="Previous"
        >
          ‹
        </button>
      </li>
      {availablePages.map((page, index) => (
        <li key={index} className="contents">
          {page === "..." ? (
            <span className={`${item} text-gray-500`}>…</span>
          ) : page === currentPage ? (
            <span
              aria-current="page"
              className={`${item} border-primary bg-primary relative z-10 text-white`}
            >
              {page}
            </span>
          ) : (
            <button type="button" className={button} onClick={() => goto(page)}>
              {page}
            </button>
          )}
        </li>
      ))}
      <li className="contents">
        <button
          type="button"
          className={button}
          onClick={next}
          aria-label="Next"
        >
          ›
        </button>
      </li>
      <li className="contents">
        <button
          type="button"
          className={button}
          onClick={last}
          aria-label="Last"
        >
          »
        </button>
      </li>
    </ul>
  </nav>
);

export { MyPagination as Pagination };

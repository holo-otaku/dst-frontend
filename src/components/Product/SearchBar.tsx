import { FavoriteRecord } from "../../hooks";
import { SeriesField, SeriesFieldDataType } from "../Series/Interfaces";
import {
  BooleanFilter,
  DatetimeFilter,
  NumberFilter,
  StringFilter,
} from "./FilterFields";
import {
  ProductSearchFilters,
  ProductSearchPayloadOperation,
} from "./Interface";
import { get, orderBy } from "lodash";

interface SearchBarProps {
  fields: SeriesField[];
  searchFields: ProductSearchFilters[];
  seriesFavoriteRecord: FavoriteRecord[];
  handleInput: (data: ProductSearchFilters) => void;
}

const MAX_FAVORITE_FIELDS = 3;
const grid = "grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-4";

export const SearchBar = ({
  fields,
  handleInput,
  searchFields,
  seriesFavoriteRecord,
}: SearchBarProps) => {
  const filterFields = fields.filter((field) => field.isFiltered);
  const topLatestLastUsedIds = orderBy(seriesFavoriteRecord, "lastUsed", "desc")
    .slice(0, MAX_FAVORITE_FIELDS)
    .map((record) => record.id);
  const favoriteFields = filterFields.filter((field) =>
    topLatestLastUsedIds.includes(get(field, "id", 0))
  );
  const hideFields = filterFields.filter(
    (field) => !topLatestLastUsedIds.includes(get(field, "id", 0))
  );

  const renderField = (field: SeriesField) => {
    const id = get(field, "id", 0);
    const searchData = searchFields.find(
      (searchField) => searchField.fieldId === id
    );
    const wrap = (children: React.ReactNode) => (
      <div key={id} className="min-w-0">
        {children}
      </div>
    );
    const handleChange = (
      value: string | number | boolean,
      operation?: ProductSearchPayloadOperation
    ) => {
      return handleInput({ fieldId: field.id!, value, operation });
    };

    switch (field.dataType) {
      case SeriesFieldDataType.number:
        return wrap(
          <NumberFilter
            {...{
              title: field.name,
              id: field.id,
              handleChange,
              searchData,
            }}
          />
        );
      case SeriesFieldDataType.string:
        return wrap(
          <StringFilter
            {...{
              title: field.name,
              id: field.id,
              handleChange,
              searchData,
            }}
          />
        );
      case SeriesFieldDataType.date:
        return wrap(
          <DatetimeFilter
            title={field.name}
            handleChange={handleChange}
            searchData={searchData}
          />
        );
      case SeriesFieldDataType.boolean:
        return wrap(
          <BooleanFilter
            title={field.name}
            handleChange={handleChange}
            searchData={searchData}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className={grid}>{favoriteFields.map(renderField)}</div>
      {hideFields.length !== 0 && (
        <details className="group rounded-md border border-gray-200 dark:border-gray-700">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 select-none after:transition-transform after:content-['▾'] group-open:border-b group-open:border-gray-200 group-open:after:rotate-180 dark:group-open:border-gray-700">
            更多選項
          </summary>
          <div className={`${grid} p-4`}>{hideFields.map(renderField)}</div>
        </details>
      )}
    </div>
  );
};

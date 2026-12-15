import { Alert } from "../ui";
import { ProductData, ProductDataAttribute } from "./Interface";
import { useNavigate } from "react-router-dom";
import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import useAxios from "axios-hooks";
import { TbPin, TbPinnedOff } from "react-icons/tb";
import {
  ModuleRegistry,
  AllCommunityModule,
  ColDef,
  GridReadyEvent,
  RowDoubleClickedEvent,
  SelectionChangedEvent,
  SortChangedEvent,
  ICellRendererParams,
  themeQuartz,
  ColumnHeaderContextMenuEvent,
  Column,
  ColumnMovedEvent,
  ColumnResizedEvent,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import ImagePreviewRenderer from "./ImagePreviewRenderer";
import CopyableCellRenderer from "./CopyableCellRenderer";
import {
  ID_COL_ID,
  applyColumnLayout,
  attrColId,
  erpColId,
  loadColumnState,
  pinColumn,
  saveColumnState,
} from "./columnLayout";
import "./ProductTable.css";

ModuleRegistry.registerModules([AllCommunityModule]);

interface ProductTableProps {
  products: ProductData[];
  sortState: { fieldId: number; order: "asc" | "desc" };
  setSortState: (sortState: { fieldId: number; order: "asc" | "desc" }) => void;
  showCheckbox: boolean;
  selectedIds: Set<number>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<number>>>;
  seriesId: number;
}

const ProductTable = ({
  products,
  sortState,
  setSortState,
  showCheckbox,
  selectedIds,
  setSelectedIds,
  seriesId,
}: ProductTableProps) => {
  const navigate = useNavigate();
  const [maxHeight, setMaxHeight] = useState("400px");
  const gridRef = useRef<AgGridReact>(null);
  const lastContextMenuPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const copyToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showCopyToast, setShowCopyToast] = useState(false);
  const [columnStateVersion, setColumnStateVersion] = useState(0);

  const [headerMenu, setHeaderMenu] = useState<{
    x: number;
    y: number;
    colId: string;
    isPinned: boolean;
  } | null>(null);

  const onColumnHeaderContextMenu = useCallback(
    (e: ColumnHeaderContextMenuEvent) => {
      const col = e.column as Column;
      if (typeof col.getColId !== "function") return;
      const colId = col.getColId();
      // Don't allow pin/unpin on the # (id) column which is lockPinned
      if (colId === ID_COL_ID) return;
      const isPinned = col.isPinnedLeft() || col.isPinnedRight();
      setHeaderMenu({
        x: lastContextMenuPos.current.x,
        y: lastContextMenuPos.current.y,
        colId,
        isPinned,
      });
    },
    []
  );

  // 只有含圖片時才需要放得下縮圖的高列，其餘用緊湊列高
  const hasPicture = products.some((p) =>
    p.attributes?.some((a) => a.dataType === "picture" && a.value)
  );
  const rowHeight = hasPicture ? 88 : 44;

  // 顏色走 ProductTable.css 的 --pt-* 變數，深淺色由 CSS 切換
  const customTheme = useMemo(
    () =>
      themeQuartz.withParams({
        backgroundColor: "var(--pt-bg)",
        foregroundColor: "var(--pt-text)",
        borderColor: "var(--pt-border)",
        headerBackgroundColor: "var(--pt-header-bg)",
        oddRowBackgroundColor: "var(--pt-bg)",
        rowHoverColor: "var(--pt-hover)",
        selectedRowBackgroundColor: "var(--pt-selected)",
        fontFamily: '"Fira Sans", sans-serif',
        fontSize: 14,
        rowHeight,
        headerHeight: 48,
        cellHorizontalPadding: 16,
        checkboxCheckedShapeColor: "var(--pt-secondary)",
        borderRadius: 8,
      }),
    [rowHeight]
  );

  useEffect(() => {
    const calculateMaxHeight = () => {
      const windowHeight = window.innerHeight;
      const headerHeight = 120;
      const footerHeight = 100;
      const paddingBuffer = 50;
      const calculatedHeight =
        windowHeight - headerHeight - footerHeight - paddingBuffer;
      setMaxHeight(`${Math.max(calculatedHeight, 300)}px`);
    };

    calculateMaxHeight();
    window.addEventListener("resize", calculateMaxHeight);
    return () => window.removeEventListener("resize", calculateMaxHeight);
  }, []);

  useEffect(() => {
    if (!headerMenu) return;
    const close = () => setHeaderMenu(null);
    document.addEventListener("click", close);
    document.addEventListener("contextmenu", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("contextmenu", close);
    };
  }, [headerMenu]);

  useEffect(() => {
    return () => {
      if (copyToastTimerRef.current) {
        clearTimeout(copyToastTimerRef.current);
      }
    };
  }, []);

  const handleCopySuccess = useCallback(() => {
    setShowCopyToast(true);
    if (copyToastTimerRef.current) {
      clearTimeout(copyToastTimerRef.current);
    }
    copyToastTimerRef.current = setTimeout(() => {
      setShowCopyToast(false);
      copyToastTimerRef.current = null;
    }, 1600);
  }, []);

  const renderCellValue = useCallback(
    (
      dataType: string,
      value: string | number | boolean | null | undefined,
      productData?: ProductData
    ) => {
      const serverBaseUrl = import.meta.env.VITE_API_HOST;

      const getProductName = () => {
        const productNameValue = productData?.attributes?.find(
          (a: ProductDataAttribute) => a.fieldName === "供應商料號"
        )?.value;
        return typeof productNameValue === "string"
          ? productNameValue
          : undefined;
      };

      if (value === null || value === undefined) return "";

      switch (dataType) {
        case "boolean":
          return value ? "是" : "否";
        case "picture":
          if (value && typeof value === "string") {
            const productName = getProductName();
            const altText = productName
              ? `${productName} 產品圖片`
              : "產品圖片";
            const thumbnail = (
              <AuthorizedImage
                src={`${serverBaseUrl}${value}`}
                alt={altText}
                style={{ maxWidth: "100px", maxHeight: "80px" }}
              />
            );
            const preview = (
              <AuthorizedImage
                src={`${serverBaseUrl}${value}`}
                alt={altText}
                style={{ maxWidth: "420px", maxHeight: "320px" }}
              />
            );
            return (
              <ImagePreviewRenderer
                thumbnail={thumbnail}
                preview={preview}
                previewWidth={420}
                previewHeight={320}
              />
            );
          }
          return "";
        default:
          return String(value);
      }
    },
    []
  );

  const columnDefs = useMemo((): ColDef[] => {
    if (products.length === 0) return [];

    const cols: ColDef[] = [];
    const attributes = products[0].attributes || [];
    const erpAttributes = products[0].erp || [];

    // Checkbox column is now handled by rowSelection config, not column definition
    cols.push({
      colId: ID_COL_ID,
      headerName: "#",
      field: "itemId",
      width: 80,
      pinned: "left",
      lockPinned: true,
      suppressMovable: true,
      resizable: true,
      cellClass: "monospace-cell",
      cellStyle: { color: "var(--pt-id)", fontWeight: "500" },
    });

    attributes.forEach((attr: ProductDataAttribute) => {
      cols.push({
        colId: attrColId(attr.fieldId),
        headerName: attr.fieldName,
        field: `attributes`,
        valueGetter: (params) => {
          const attribute = (params.data as ProductData)?.attributes?.find(
            (a: ProductDataAttribute) => a.fieldId === attr.fieldId
          );
          return attribute?.value;
        },
        cellRenderer: (params: ICellRendererParams<ProductData>) => {
          const attribute = params.data?.attributes?.find(
            (a: ProductDataAttribute) => a.fieldId === attr.fieldId
          );
          if (!attribute) return "";
          const rendered = renderCellValue(
            attribute.dataType,
            attribute.value,
            params.data
          );
          if (attribute.dataType === "picture") return rendered;
          const textValue =
            attribute.value != null ? String(attribute.value) : "";
          return (
            <CopyableCellRenderer
              value={textValue}
              onCopySuccess={handleCopySuccess}
            >
              {rendered}
            </CopyableCellRenderer>
          );
        },
        minWidth: 100,
        resizable: true,
        sortable: true,
        // 排序由後端做（跨分頁、數字依大小），表格只顯示排序箭頭，不在本頁再排一次
        comparator: () => 0,
      });
    });

    erpAttributes.forEach((erp) => {
      cols.push({
        colId: erpColId(erp.key),
        headerName: erp.key,
        field: "erp",
        valueGetter: (params) => {
          const erpData = (params.data as ProductData)?.erp?.find(
            (e) => e.key === erp.key
          );
          return erpData?.value || "";
        },
        minWidth: 100,
        resizable: true,
        cellStyle: (params) => {
          const data = params.data as ProductData | undefined;
          if (data?.isDeleted || data?.hasArchive) {
            return undefined;
          }
          return { backgroundColor: "var(--pt-erp-bg)" };
        },
      });
    });

    return applyColumnLayout(cols, loadColumnState(seriesId));
  }, [
    products,
    seriesId,
    showCheckbox,
    renderCellValue,
    handleCopySuccess,
    columnStateVersion,
  ]);

  const rowSelection = useMemo(
    () => ({
      mode: "multiRow" as const,
      checkboxes: showCheckbox,
      headerCheckbox: showCheckbox,
      enableClickSelection: false,
      selectAll: "filtered" as const,
    }),
    [showCheckbox]
  );

  useEffect(() => {
    if (!gridRef.current?.api) return;

    const api = gridRef.current.api;
    api.forEachNode((node) => {
      const data = node.data as ProductData | undefined;
      if (!data) return;
      const isSelected = selectedIds.has(data.itemId);
      node.setSelected(isSelected);
    });
  }, [selectedIds]);

  const selectionColumnDef = useMemo(
    () => ({
      width: 50,
      minWidth: 50,
      maxWidth: 50,
      resizable: false,
      suppressMovable: true,
      lockPosition: "left" as const,
      pinned: "left" as const,
      headerName: "",
    }),
    []
  );

  const onSelectionChanged = useCallback(
    (event: SelectionChangedEvent<ProductData>) => {
      const selectedNodes = event.api.getSelectedNodes();
      const newSelectedIds = new Set(
        selectedNodes.map((node) => (node.data as ProductData).itemId)
      );
      setSelectedIds(newSelectedIds);
    },
    [setSelectedIds]
  );

  const onSortChanged = useCallback(
    (event: SortChangedEvent) => {
      const columnState = event.api.getColumnState();
      const sortedColumn = columnState.find((col) => col.sort !== null);

      if (sortedColumn) {
        const colId = sortedColumn.colId || "";
        if (colId.startsWith("attr_")) {
          const fieldId = parseInt(colId.split("_")[1]);
          const order = sortedColumn.sort === "asc" ? "asc" : "desc";
          setSortState({ fieldId, order });
        }
      } else {
        setSortState({ fieldId: -1, order: "asc" });
      }
    },
    [setSortState]
  );

  const onRowDoubleClicked = useCallback(
    (event: RowDoubleClickedEvent<ProductData>) => {
      if (!event.data) return;
      navigate(`/products/${event.data.itemId}/edit`);
    },
    [navigate]
  );

  // Save column state whenever the user finishes dragging a column.
  // finished=true means the drag is complete (not mid-drag).
  // source check ensures we only persist user-initiated moves, not ag-grid
  // internal reordering that fires during columnDefs updates (e.g. series switch).
  const onColumnMoved = useCallback(
    (params: ColumnMovedEvent<ProductData>) => {
      if (!params.finished) return;
      if (params.source !== "uiColumnMoved") return;
      saveColumnState(seriesId, params.api.getColumnState());
    },
    [seriesId]
  );

  const onColumnResized = useCallback(
    (params: ColumnResizedEvent<ProductData>) => {
      if (!params.finished) return;
      if (params.source !== "uiColumnResized") return;
      saveColumnState(seriesId, params.api.getColumnState());
    },
    [seriesId]
  );

  const onGridReady = useCallback(
    (params: GridReadyEvent<ProductData>) => {
      if (sortState.fieldId !== -1) {
        const colId = attrColId(sortState.fieldId);
        params.api.applyColumnState({
          state: [
            {
              colId,
              sort: sortState.order,
            },
          ],
          defaultState: { sort: null },
        });
      }
      // Column pin/order state is now encoded directly into columnDefs via
      // the useMemo (which reads localStorage). Auto-size only when no saved
      // state exists so columns aren't too narrow on first visit.
      if (!loadColumnState(seriesId)) {
        params.api.autoSizeAllColumns();
      }
    },
    [sortState, seriesId]
  );

  useEffect(() => {
    if (!gridRef.current?.api || sortState.fieldId === -1) return;

    const colId = attrColId(sortState.fieldId);
    gridRef.current.api.applyColumnState({
      state: [
        {
          colId,
          sort: sortState.order,
        },
      ],
      defaultState: { sort: null },
    });
  }, [sortState]);

  if (products.length === 0) {
    return <Alert>查不到任何符合條件的產品!</Alert>;
  }

  return (
    <div
      className="product-table-container"
      style={
        {
          height: maxHeight,
          width: "100%",
          "--pt-row-height": `${rowHeight}px`,
        } as React.CSSProperties
      }
      onContextMenu={(ev) => {
        lastContextMenuPos.current = { x: ev.clientX, y: ev.clientY };
        const target = ev.target as HTMLElement;
        if (target.closest(".ag-header-cell")) {
          ev.preventDefault();
        }
      }}
    >
      {showCopyToast && (
        <div className="copy-toast" role="status" aria-live="polite">
          已複製到剪貼簿
        </div>
      )}
      <AgGridReact
        ref={gridRef}
        theme={customTheme}
        rowData={products}
        columnDefs={columnDefs}
        defaultColDef={{ suppressHeaderMenuButton: false, autoHeight: true }}
        rowSelection={rowSelection}
        selectionColumnDef={selectionColumnDef}
        onSelectionChanged={onSelectionChanged}
        onSortChanged={onSortChanged}
        onRowDoubleClicked={onRowDoubleClicked}
        onGridReady={onGridReady}
        onColumnMoved={onColumnMoved}
        onColumnResized={onColumnResized}
        onColumnHeaderContextMenu={onColumnHeaderContextMenu}
        rowClassRules={{
          "row-deleted": (params) => {
            const data = params.data as ProductData | undefined;
            return !!data?.isDeleted;
          },
          "row-archived": (params) => {
            const data = params.data as ProductData | undefined;
            return !!data?.hasArchive && !data?.isDeleted;
          },
        }}
        domLayout="normal"
        enableCellTextSelection={true}
        ensureDomOrder={true}
      />
      {headerMenu && (
        <div
          className="col-header-context-menu"
          style={{ top: headerMenu.y, left: headerMenu.x }}
          onClick={(ev) => ev.stopPropagation()}
        >
          <button
            className="col-header-context-menu__item"
            onClick={() => {
              if (!gridRef.current?.api) return;
              const base =
                loadColumnState(seriesId) ??
                gridRef.current.api.getColumnState();
              saveColumnState(
                seriesId,
                pinColumn(
                  base,
                  headerMenu.colId,
                  headerMenu.isPinned ? null : "left"
                )
              );
              setColumnStateVersion((v) => v + 1);
              setHeaderMenu(null);
            }}
          >
            <span className="col-header-context-menu__icon">
              {headerMenu.isPinned ? <TbPinnedOff /> : <TbPin />}
            </span>
            {headerMenu.isPinned ? "取消釘選" : "釘選到左側"}
          </button>
        </div>
      )}
    </div>
  );
};

const AuthorizedImage = ({
  src,
  alt,
  style,
}: {
  src: string;
  alt: string;
  style: React.CSSProperties;
}) => {
  const [imageSrc, setImageSrc] = useState<string>("");
  const blobUrlRef = useRef<string>("");

  const [{ loading }, fetchImage] = useAxios<Blob>(
    {
      method: "GET",
      responseType: "blob",
    },
    { manual: true }
  );

  useEffect(() => {
    const imageId = src.split("/image/")[1];

    if (imageId) {
      fetchImage({
        url: `/image/${imageId}`,
      })
        .then((response) => {
          // Revoke previous blob URL before creating new one
          if (blobUrlRef.current && blobUrlRef.current.startsWith("blob:")) {
            URL.revokeObjectURL(blobUrlRef.current);
          }

          const blobUrl = URL.createObjectURL(response.data);
          blobUrlRef.current = blobUrl;
          setImageSrc(blobUrl);
        })
        .catch((error) => {
          console.error("Error fetching image:", error);
        });
    }

    return () => {
      if (blobUrlRef.current && blobUrlRef.current.startsWith("blob:")) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = "";
      }
    };
  }, [src, fetchImage]);

  if (loading) {
    return (
      <div
        className="bg-gray-200 border border-gray-300 flex items-center justify-center text-gray-500 text-xs"
        style={style}
      >
        Loading...
      </div>
    );
  }

  if (!imageSrc) {
    return (
      <div
        className="bg-gray-200 border border-gray-300 flex items-center justify-center text-gray-500 text-xs"
        style={style}
      >
        No Image
      </div>
    );
  }

  return (
    <img
      src={imageSrc}
      alt={alt}
      style={style}
      className="object-cover rounded"
    />
  );
};

export default ProductTable;

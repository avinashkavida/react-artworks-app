import React, { useEffect, useMemo, useRef, useState } from "react";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Paginator } from "primereact/paginator";
import { InputNumber } from "primereact/inputnumber";
import { Button } from "primereact/button";
import { OverlayPanel } from "primereact/overlaypanel";
import "primereact/resources/themes/saga-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";

// Artwork data type
type Artwork = {
  id: number;
  title: string | null;
  place_of_origin: string | null;
  artist_display: string | null;
  inscriptions: string | null;
  date_start: number | null;
  date_end: number | null;
};

type ApiResponse = {
  data: Array<any>;
  pagination?: {
    total?: number;
    limit?: number;
    offset?: number;
    total_pages?: number;
    current_page?: number;
  };
};

export default function ArtworkTable() {
  const [rowsPerPage, setRowsPerPage] = useState(12);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [pageData, setPageData] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [deselectedIds, setDeselectedIds] = useState<Set<number>>(new Set());
  const [remainingSelect, setRemainingSelect] = useState(0);
  const overlayRef = useRef<OverlayPanel | null>(null);
  const [customCount, setCustomCount] = useState<number | null>(null);

  // Fetch artworks data when page or rows change
  useEffect(() => {
    const controller = new AbortController();

    const getArtworks = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `https://api.artic.edu/api/v1/artworks?page=${currentPage}&limit=${rowsPerPage}`,
          { signal: controller.signal }
        );
        const json: ApiResponse = await response.json();

        const artworks: Artwork[] = (json.data || []).map((item) => ({
          id: item.id,
          title: item.title ?? "",
          place_of_origin: item.place_of_origin ?? "",
          artist_display: item.artist_display ?? "",
          inscriptions: item.inscriptions ?? "",
          date_start: item.date_start ?? null,
          date_end: item.date_end ?? null,
        }));

        setPageData(artworks);
        setTotalRecords(json.pagination?.total ?? 0);

        // Handle remaining selection across pages
        if (remainingSelect > 0) {
          setSelectedIds((prev) => {
            const updated = new Set(prev);
            let left = remainingSelect;
            for (const art of artworks) {
              if (left <= 0) break;
              if (updated.has(art.id) || deselectedIds.has(art.id)) continue;
              updated.add(art.id);
              left--;
            }
            if (left !== remainingSelect) {
              const allocated = remainingSelect - left;
              setRemainingSelect((prevVal) => prevVal - allocated);
            }
            return updated;
          });
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          console.error("Error fetching data:", err);
        }
      } finally {
        setLoading(false);
      }
    };

    getArtworks();
    return () => controller.abort();
  }, [currentPage, rowsPerPage]);

  // Toggle single row checkbox
  const toggleRow = (id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      const updated = new Set(prev);
      if (checked) {
        updated.add(id);
        setDeselectedIds((d) => {
          const nd = new Set(d);
          nd.delete(id);
          return nd;
        });
      } else {
        updated.delete(id);
        setRemainingSelect((count) => count + 1);
        setDeselectedIds((d) => {
          const nd = new Set(d);
          nd.add(id);
          return nd;
        });
      }
      return updated;
    });
  };

  // Select all on current page
  const selectAllCurrentPage = () => {
    setSelectedIds((prev) => {
      const updated = new Set(prev);
      for (const item of pageData) {
        if (!deselectedIds.has(item.id)) updated.add(item.id);
      }
      return updated;
    });
  };

  // Deselect all on current page
  const deselectAllCurrentPage = () => {
    setSelectedIds((prev) => {
      const updated = new Set(prev);
      for (const item of pageData) {
        updated.delete(item.id);
      }
      return updated;
    });
    setDeselectedIds((prev) => {
      const updated = new Set(prev);
      for (const item of pageData) updated.add(item.id);
      return updated;
    });
  };

  // Handle page change
  const onPageChange = (event: { page: number; rows: number }) => {
    setRowsPerPage(event.rows);
    setCurrentPage(event.page + 1);
  };

  // Custom selection (select N items across pages)
  const applyCustomSelection = () => {
    const n = customCount ?? 0;
    if (n <= 0) {
      alert("Please enter a positive number.");
      return;
    }

    setRemainingSelect((val) => val + n);
    setSelectedIds((prev) => {
      const updated = new Set(prev);
      let left = n;
      for (const item of pageData) {
        if (left <= 0) break;
        if (updated.has(item.id) || deselectedIds.has(item.id)) continue;
        updated.add(item.id);
        left--;
      }
      const done = n - left;
      if (done > 0) setRemainingSelect((val) => val - done);
      return updated;
    });

    setCustomCount(null);
    overlayRef.current?.hide?.();
  };

  // Get selected rows of current page
  const selectedRows = useMemo(() => {
    return pageData.filter((r) => selectedIds.has(r.id));
  }, [pageData, selectedIds]);

  // Render checkbox column
  const checkboxColumn = (rowData: Artwork) => {
    const checked = selectedIds.has(rowData.id);
    return (
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => toggleRow(rowData.id, e.target.checked)}
      />
    );
  };

  // Header section with buttons
  const header = (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <div>
        <Button label="Select All (page)" onClick={selectAllCurrentPage} className="p-button-sm p-mr-2" />
        <Button
          label="Deselect All (page)"
          onClick={deselectAllCurrentPage}
          className="p-button-sm p-button-secondary"
        />
      </div>
      <div>
        <Button
          label="Custom Select N"
          icon="pi pi-plus"
          onClick={(e) => overlayRef.current?.toggle(e)}
        />
        <OverlayPanel ref={overlayRef} showCloseIcon>
          <div style={{ width: 260 }}>
            <label htmlFor="count">Enter number of rows to select</label>
            <InputNumber
              id="count"
              value={customCount ?? undefined}
              onValueChange={(e) => setCustomCount(e.value as number)}
              showButtons
            />
            <div style={{ marginTop: 8 }}>
              <Button label="Apply" onClick={applyCustomSelection} />
            </div>
            <small>This will select rows on pages as you open them.</small>
          </div>
        </OverlayPanel>
      </div>
    </div>
  );

  return (
    <div>
      <h2>Art Institute – Artworks</h2>

      <DataTable
        value={pageData}
        header={header}
        dataKey="id"
        paginator={false}
        loading={loading}
        responsiveLayout="stack"
      >
        <Column body={checkboxColumn} style={{ width: "3em" }} />
        <Column field="title" header="Title" />
        <Column field="place_of_origin" header="Place of Origin" />
        <Column field="artist_display" header="Artist" />
        <Column field="inscriptions" header="Inscriptions" />
        <Column field="date_start" header="Start Date" />
        <Column field="date_end" header="End Date" />
      </DataTable>

      <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          Selected total: {selectedIds.size} | Remaining: {remainingSelect}
        </div>
        <Paginator
          first={(currentPage - 1) * rowsPerPage}
          rows={rowsPerPage}
          totalRecords={totalRecords || 0}
          onPageChange={(e) =>
            onPageChange({
              page: Math.floor((e.first || 0) / (e.rows || rowsPerPage)),
              rows: e.rows || rowsPerPage,
            })
          }
          template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          rowsPerPageOptions={[6, 12, 24]}
        />
      </div>
    </div>
  );
}

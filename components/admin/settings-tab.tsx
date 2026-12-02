"use client";

import { useState } from "react";
import {
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Plus,
  Check,
  AlertTriangle,
  FolderEdit,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  exportAllData,
  importAllData,
  resetToSampleData,
  clearAllData,
  listExpenseCategories,
  saveExpenseCategories,
} from "@/lib/local-db";
import type { ExpenseCategory } from "@/types/references";

export function SettingsTab({ onDataReset }: { onDataReset?: () => void }) {
  const [categories, setCategories] = useState<ExpenseCategory[]>(() =>
    listExpenseCategories()
  );
  const [newCat, setNewCat] = useState("");
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editingCatName, setEditingCatName] = useState("");

  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const notify = (text: string, type: "success" | "error" = "success") => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 3500);
  };

  // Export JSON backup
  const handleExportJson = () => {
    try {
      const json = exportAllData();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ivory-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify("Full data backup exported successfully");
    } catch (err) {
      notify("Failed to export backup: " + err, "error");
    }
  };

  // Import JSON backup
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target?.result as string;
        const result = importAllData(text);
        if (result.success) {
          setCategories(listExpenseCategories());
          onDataReset?.();
          notify("Data imported and restored successfully!");
        } else {
          notify("Import failed: " + result.error, "error");
        }
      } catch (err) {
        notify("Invalid JSON file", "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Reset to sample data
  const handleResetSample = () => {
    if (
      confirm(
        "Reset local data back to initial sample state? Any new orders or designs created locally will be overwritten by sample records."
      )
    ) {
      resetToSampleData();
      setCategories(listExpenseCategories());
      onDataReset?.();
      notify("Reset to sample data complete!");
    }
  };

  // Clear all data
  const handleClearAll = () => {
    const code = prompt('Type "DELETE" to permanently clear all local orders, expenses and references:');
    if (code === "DELETE") {
      clearAllData();
      setCategories(listExpenseCategories());
      onDataReset?.();
      notify("All local data has been erased.");
    }
  };

  // Categories management
  const handleAddCategory = () => {
    const trimmed = newCat.trim() as ExpenseCategory;
    if (!trimmed) return;
    if (categories.includes(trimmed)) {
      notify("Category already exists", "error");
      return;
    }
    const updated = [...categories, trimmed];
    saveExpenseCategories(updated);
    setCategories(updated);
    setNewCat("");
    notify(`Added category "${trimmed}"`);
  };

  const handleSaveEditCategory = (idx: number) => {
    const trimmed = editingCatName.trim() as ExpenseCategory;
    if (!trimmed) return;
    const updated = [...categories];
    updated[idx] = trimmed;
    saveExpenseCategories(updated);
    setCategories(updated);
    setEditingIdx(null);
    notify(`Renamed category to "${trimmed}"`);
  };

  const handleDeleteCategory = (cat: ExpenseCategory) => {
    if (categories.length <= 1) {
      notify("At least one expense category must remain", "error");
      return;
    }
    if (confirm(`Delete category "${cat}"?`)) {
      const updated = categories.filter((c) => c !== cat);
      saveExpenseCategories(updated);
      setCategories(updated);
      notify(`Removed category "${cat}"`);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-serif text-3xl text-text">Studio Settings & Data</h1>
        <p className="mt-1 text-sm text-text-muted">
          Manage local backups, restore sample presets, or configure custom expense categories.
        </p>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl p-3 text-sm animate-in fade-in ${
            statusMsg.type === "success"
              ? "bg-sage-soft text-sage border border-sage/30 font-medium"
              : "bg-rose-50 text-destructive border border-rose-200"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Expense Categories Editor */}
      <div className="card-soft p-6 space-y-5">
        <div>
          <h2 className="font-serif text-xl text-text flex items-center gap-2">
            <FolderEdit className="h-5 w-5 text-sage" />
            <span>Expense Categories</span>
          </h2>
          <p className="text-xs text-text-muted mt-1">
            Used when categorising material and operational expenses across orders and the studio.
          </p>
        </div>

        {/* Existing categories list */}
        <div className="flex flex-wrap gap-2">
          {categories.map((cat, idx) => (
            <div
              key={cat}
              className="flex items-center gap-1.5 rounded-xl border border-border bg-ivory px-3 py-1.5 text-sm text-text shadow-sm"
            >
              {editingIdx === idx ? (
                <div className="flex items-center gap-1">
                  <Input
                    size={10}
                    value={editingCatName}
                    onChange={(e) => setEditingCatName(e.target.value)}
                    className="h-7 text-xs bg-surface border-border text-text"
                    autoFocus
                  />
                  <button
                    onClick={() => handleSaveEditCategory(idx)}
                    className="text-sage hover:text-text font-medium"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <span
                    onClick={() => {
                      setEditingIdx(idx);
                      setEditingCatName(cat);
                    }}
                    className="cursor-pointer hover:underline"
                    title="Click to edit"
                  >
                    {cat}
                  </span>
                  <button
                    onClick={() => handleDeleteCategory(cat)}
                    className="text-text-muted hover:text-destructive ml-1"
                    title="Delete category"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Add new category form */}
        <div className="flex max-w-sm items-center gap-2 pt-2">
          <Input
            placeholder="New category name..."
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            className="bg-surface border-border text-text"
          />
          <Button onClick={handleAddCategory} disabled={!newCat.trim()} size="sm">
            Add
          </Button>
        </div>
      </div>

      {/* Data Backup & Restore */}
      <div className="card-soft p-6 space-y-6">
        <div>
          <h2 className="font-serif text-xl text-text">Local Database Management</h2>
          <p className="text-xs text-text-muted mt-1">
            Data is saved locally in this browser. Export backups regularly to transfer between computers.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Export JSON */}
          <div className="rounded-2xl border border-border bg-ivory p-4 space-y-3">
            <span className="font-semibold text-sm text-text">Export Backup</span>
            <p className="text-xs text-text-muted leading-relaxed">
              Download all orders, job expenses, design references and categories as a single JSON file.
            </p>
            <Button variant="outline" size="sm" onClick={handleExportJson} className="gap-2">
              <Download className="h-4 w-4" /> Export All Data (JSON)
            </Button>
          </div>

          {/* Import JSON */}
          <div className="rounded-2xl border border-border bg-ivory p-4 space-y-3">
            <span className="font-semibold text-sm text-text">Restore from Backup</span>
            <p className="text-xs text-text-muted leading-relaxed">
              Upload an Ivory JSON backup file to restore all saved records into this browser.
            </p>
            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text hover:bg-ivory shadow-sm">
              <Upload className="h-3.5 w-3.5 text-sage" />
              <span>Select Backup File (JSON)</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Danger zone: Reset & Clear */}
        <div className="border-t border-border pt-6 space-y-4">
          <span className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Presets & Reset
          </span>

          <div className="flex flex-wrap items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetSample}
              className="gap-2 text-text"
            >
              <RotateCcw className="h-4 w-4 text-sage" /> Reset to Sample Data
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleClearAll}
              className="gap-2 text-terracotta border-terracotta/30 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" /> Clear All Local Data
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

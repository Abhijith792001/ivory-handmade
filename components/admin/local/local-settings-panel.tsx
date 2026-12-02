"use client";
import { useState } from "react";
import { Download, Upload, RefreshCw, Trash2, ShieldAlert, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalStore } from "@/store/local-store";
import { clearAllData, exportAllDataJson, importAllDataJson, resetToSampleData } from "@/lib/local-db";
import { createZipArchive } from "@/lib/simple-zip";
import { isoDateFromToday } from "@/lib/utils";

export function LocalSettingsPanel() {
  const store = useLocalStore();
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [exportingZip, setExportingZip] = useState(false);

  const handleExportJson = () => {
    const jsonStr = exportAllDataJson();
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ivory-studio-backup-${isoDateFromToday(0)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importAllDataJson(reader.result as string);
      if (result.success) {
        setImportStatus("Data imported successfully!");
      } else {
        setImportStatus(`Import failed: ${result.message}`);
      }
      setTimeout(() => setImportStatus(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleResetSample = () => {
    if (confirm("Reset all orders, expenses, and references back to the sample catalogue? Any unsaved local edits will be replaced.")) {
      resetToSampleData();
      alert("Sample data restored!");
    }
  };

  const handleClearAll = () => {
    const confirmed = prompt('Type "CLEAR" in capital letters to confirm deleting all orders, expenses, and references:');
    if (confirmed === "CLEAR") {
      clearAllData();
      alert("All local data cleared.");
    }
  };

  // Export references for website (ZIP containing public/data/references.json and extracted base64 images)
  const handleExportReferencesZip = async () => {
    setExportingZip(true);
    try {
      const refs = store.references;
      const files: { filename: string; data: Uint8Array }[] = [];

      // Clean reference images: if they are data-urls, extract them to files in images/references/
      const cleanedReferences = refs.map((ref, refIdx) => {
        const cleanedImages = ref.images.map((img, imgIdx) => {
          if (img.startsWith("data:image/")) {
            const matches = img.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
            if (matches) {
              const rawExt = matches[1].toLowerCase();
              const ext = rawExt === "jpeg" ? "jpg" : rawExt === "svg+xml" ? "svg" : rawExt;
              const b64 = matches[2];
              const binary = atob(b64);
              const bytes = new Uint8Array(binary.length);
              for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
              }
              const imgFilename = `images/references/${ref.slug}-${imgIdx + 1}.${ext}`;
              files.push({
                filename: imgFilename,
                data: bytes,
              });
              return `/${imgFilename}`;
            }
          }
          return img;
        });

        return {
          ...ref,
          images: cleanedImages,
        };
      });

      // Add data/references.json to zip
      const jsonContent = JSON.stringify(cleanedReferences, null, 2);
      files.push({
        filename: "data/references.json",
        data: new TextEncoder().encode(jsonContent),
      });

      // Add README instructions inside the zip
      const instructions = `Ivory References Website Bundle
================================
How to publish these references:
1. Unzip this archive directly into the 'public/' directory of your Ivory project.
   - It will place 'references.json' in 'public/data/'
   - It will place any new reference images in 'public/images/references/'
2. Run 'git add public/' and redeploy (or restart next.js).
3. The /references page will now render all new designs for every customer!
`;
      files.push({
        filename: "README_PUBLISH.txt",
        data: new TextEncoder().encode(instructions),
      });

      const zipBytes = createZipArchive(files);
      const blob = new Blob([zipBytes as unknown as BlobPart], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ivory-references-website-bundle-${isoDateFromToday(0)}.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`Could not create bundle: ${err.message}`);
    } finally {
      setExportingZip(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-serif text-3xl text-brown">Studio Settings & Backup</h1>
        <p className="text-[13px] text-muted">
          Manage your local database, export backups, restore data, and publish references to the website.
        </p>
      </div>

      {importStatus && (
        <div className="rounded-xl bg-sage-50 border border-sage-light p-4 text-[14px] text-sage-dark font-medium">
          {importStatus}
        </div>
      )}

      {/* Website Publish Section */}
      <div className="rounded-3xl bg-ivory p-6 sm:p-8 border border-brown/15 shadow-soft space-y-4">
        <div className="flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sage-50 text-sage-dark">
            <Archive className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-serif text-xl text-brown">Publish Design References to Website</h2>
            <p className="text-[13px] text-ink mt-1 leading-relaxed">
              Downloads a zip bundle containing <code className="bg-cream px-1.5 py-0.5 rounded text-[12px]">references.json</code> and any newly added reference photos. Unzip into your project&apos;s <code className="bg-cream px-1.5 py-0.5 rounded text-[12px]">public/</code> directory and redeploy so visitors on other devices see your new designs.
            </p>
          </div>
        </div>

        <div className="pt-2">
          <Button
            onClick={handleExportReferencesZip}
            disabled={exportingZip}
            className="rounded-full shadow-soft"
          >
            <Download className="h-4 w-4 mr-2" />
            {exportingZip ? "Generating zip bundle..." : "Export references for the website (.zip)"}
          </Button>
        </div>
      </div>

      {/* Backup and restore */}
      <div className="rounded-3xl bg-ivory p-6 sm:p-8 border border-brown/15 shadow-soft space-y-6">
        <h2 className="font-serif text-xl text-brown">Data Backup & Device Transfer</h2>
        <p className="text-[13px] text-ink">
          Since Ivory operates in local mode, all orders, expenses, and customer records are saved safely in your browser storage. Use these tools to back up your data or move it to a laptop or new phone.
        </p>

        <div className="flex flex-wrap gap-4 pt-2">
          <Button
            variant="outline"
            onClick={handleExportJson}
            className="rounded-full border-brown/20 text-brown hover:bg-cream"
          >
            <Download className="h-4 w-4 mr-2" /> Export all data (JSON)
          </Button>

          <label className="cursor-pointer inline-flex items-center gap-2 rounded-full border border-brown/20 bg-ivory px-4 py-2 text-[14px] font-medium text-brown hover:bg-cream transition">
            <Upload className="h-4 w-4" /> Import data (JSON)
            <input type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-3xl bg-[#FFF6F4] p-6 sm:p-8 border border-[#F4D0C6] space-y-6">
        <div className="flex items-center gap-2 text-destructive font-medium">
          <ShieldAlert className="h-5 w-5" /> Data Reset & Clear Options
        </div>

        <div className="flex flex-wrap gap-4">
          <Button
            variant="outline"
            onClick={handleResetSample}
            className="rounded-full border-[#F4D0C6] text-brown hover:bg-[#FFEBE5]"
          >
            <RefreshCw className="h-4 w-4 mr-2" /> Reset to sample data
          </Button>

          <Button
            variant="destructive"
            onClick={handleClearAll}
            className="rounded-full"
          >
            <Trash2 className="h-4 w-4 mr-2" /> Clear all data
          </Button>
        </div>
        <p className="text-[12px] text-muted">
          &ldquo;Reset to sample data&rdquo; restores 9 sample orders and 12 curated botanical references. &ldquo;Clear all data&rdquo; completely wipes orders and expenses from this browser.
        </p>
      </div>
    </div>
  );
}

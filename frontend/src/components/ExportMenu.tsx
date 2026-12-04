import { Download } from 'lucide-react';
import { useState } from 'react';
import { ActionMenu } from './ActionMenu';
import { reportData } from '../lib/reportData';
import type { Filters, Project, Workspace } from '../lib/types';
export function ExportMenu({
  w,
  projects,
  filters,
  path,
  title,
  recordStatus,
}: {
  w: Workspace;
  projects: Project[];
  filters: Filters;
  path: string;
  title: string;
  recordStatus?: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function run(format: 'csv' | 'pdf' | 'xlsx') {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { exportReport } = await import('../lib/exportReport');
      await exportReport(reportData(w, projects, filters, path, title, recordStatus), format);
    } catch (e) {
      setError('No se pudo exportar: ' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="export-control">
      <ActionMenu
        label="Exportar"
        className="button secondary"
        trigger={
          <>
            <Download size={16} />
            {busy ? 'Generando…' : 'Exportar'}
          </>
        }
      >
        {(['pdf', 'xlsx', 'csv'] as const).map((f) => (
          <button key={f} disabled={busy} onClick={() => void run(f)}>
            Descargar {f.toUpperCase()}
          </button>
        ))}
      </ActionMenu>
      {error && (
        <span className="export-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

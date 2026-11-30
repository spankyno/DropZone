/** Limits for free-tier / browser P2P transfers. */
export const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500 MB per file
export const MAX_TOTAL_SIZE = 1.5 * 1024 * 1024 * 1024; // 1.5 GB total batch
export const MAX_FILES_PER_TRANSFER = 50;
export const WARN_FILE_SIZE = 100 * 1024 * 1024; // warn above 100 MB

export interface FileValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  accepted: File[];
}

export function validateFiles(files: File[]): FileValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const accepted: File[] = [];

  if (files.length === 0) {
    return { ok: false, errors: ['No se seleccionaron archivos.'], warnings, accepted };
  }

  if (files.length > MAX_FILES_PER_TRANSFER) {
    errors.push(`Máximo ${MAX_FILES_PER_TRANSFER} archivos por transferencia.`);
  }

  let total = 0;
  for (const f of files.slice(0, MAX_FILES_PER_TRANSFER)) {
    if (f.size > MAX_FILE_SIZE) {
      errors.push(`“${f.name}” supera el límite de ${formatMb(MAX_FILE_SIZE)} por archivo.`);
      continue;
    }
    if (f.size > WARN_FILE_SIZE) {
      warnings.push(`“${f.name}” es grande (${formatMb(f.size)}). La transferencia puede tardar.`);
    }
    total += f.size;
    accepted.push(f);
  }

  if (total > MAX_TOTAL_SIZE) {
    errors.push(`El total supera ${formatMb(MAX_TOTAL_SIZE)}. Reduce el lote.`);
  }

  return {
    ok: errors.length === 0 && accepted.length > 0,
    errors,
    warnings,
    accepted,
  };
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
}
